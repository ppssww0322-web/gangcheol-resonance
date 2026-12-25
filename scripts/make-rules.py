"""Firebase 보안 규칙을 만든다: python3 scripts/make-rules.py  →  firebase/database.rules.json
같은 조건이 여러 번 나와서 손으로 쓰지 않고 여기서 조립한다. 고친 뒤에는 사용자가 콘솔에 다시 붙여넣어야 한다."""
import json, os

ME = 'auth != null'
OLD = 60000  # 방장이 이만큼(1분) 소식이 없으면 버려진 방으로 본다

def room(up):
    """지금 있는 방. up은 규칙이 놓인 깊이."""
    return "root.child('rooms/' + $code)"

HOST = f"{room(0)}.child('host').val() === auth.uid"
GUEST = f"{room(0)}.child('guest').val() === auth.uid"
# 값이 없는 칸을 숫자와 비교하면 규칙 전체가 거부되므로 숫자인지 먼저 본다.
old = lambda at: f"({at}.isNumber() && {at}.val() < now - {OLD})"
STALE = old(f"{room(0)}.child('beat')")
GONE = "!newData.exists()"
text = lambda lo, hi: f"newData.isString() && newData.val().length >= {lo} && newData.val().length <= {hi}"
number = lambda lo, hi: f"newData.isNumber() && newData.val() >= {lo} && newData.val() <= {hi}"
v = lambda rule: {'.validate': rule}
NO = {'$other': v('false')}
NAME = v("newData.isString() && newData.val().matches(/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_-][가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]{0,8}[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_-]$/)")
CHAR = v("newData.isString() && newData.val().matches(/^[a-z]{2,12}$/)")
PICK = {'.validate': "newData.hasChildren(['c', 'a', 'b', 'ok'])", 'c': CHAR, 'a': CHAR, 'b': CHAR, 'ok': v('newData.isBoolean()'), **NO}

# rooms/<코드> 바로 아래 칸에서 본 방의 앞뒤 모습
was = "data.parent()"
will = "newData.parent()"
host_only = f"{ME} && {will}.child('host').val() === auth.uid && {was}.child('host').val() === auth.uid"

rooms = {
    '.read': ME,
    # 새로 만들기: 비어 있거나 버려진 코드만. 지우기: 방장, 손님, 또는 버려진 방.
    '.write': f"{ME} && $code.matches(/^[0-9]{{4}}$/) && ((newData.exists() && newData.child('host').val() === auth.uid && (!data.exists() || {old("data.child('beat')")}))"
              f" || (!newData.exists() && (data.child('host').val() === auth.uid || data.child('guest').val() === auth.uid || {old("data.child('beat')")})))",
    '.validate': "newData.hasChildren(['v', 'host', 'hn', 'open', 'phase', 'beat', 'made'])",
    'v': {'.write': 'false', **v(text(4, 16))},
    'host': v(text(6, 128)),
    'hn': NAME,
    'open': v('newData.isBoolean()'),
    'quick': v('newData.isBoolean()'),
    'made': v('newData.isNumber() && newData.val() <= now + 5000'),
    'beat': {'.write': host_only, **v('newData.val() === now')},
    'phase': {'.write': host_only, **v("newData.val() === 'wait' || newData.val() === 'fight'")},
    'stage': {'.write': host_only, **v("newData.isString() && newData.val().matches(/^[a-z]{3,16}$/)")},
    'game': {'.write': host_only, '.validate': "newData.hasChildren(['n', 'stage', 'chars', 'delay'])",
             'n': v(number(1, 1e6)), 'stage': v("newData.isString() && newData.val().matches(/^[a-z]{3,16}$/)"),
             'chars': v("newData.isString() && newData.val().matches(/^[a-z]{2,12}(,[a-z]{2,12}){5}$/)"), 'delay': v(number(1, 30)), **NO},
    # 손님 자리는 비어 있을 때만 앉을 수 있어서, 둘이 동시에 들어와도 한 명만 성공한다.
    'guest': {'.write': f"{ME} && ((!data.exists() && newData.val() === auth.uid && {was}.child('host').val() !== auth.uid && {was}.child('host').exists())"
                        f" || (!newData.exists() && (data.val() === auth.uid || {was}.child('host').val() === auth.uid)))",
              **v(text(6, 128))},
    'gn': {'.write': f"{ME} && ({will}.child('guest').val() === auth.uid || (!newData.exists() && ({was}.child('guest').val() === auth.uid || {was}.child('host').val() === auth.uid)))", **NAME},
    'picks': {
        'host': {'.write': f"{ME} && data.parent().parent().child('host').val() === auth.uid", **PICK},
        'guest': {'.write': f"{ME} && (newData.parent().parent().child('guest').val() === auth.uid || (!newData.exists() && (data.parent().parent().child('guest').val() === auth.uid || data.parent().parent().child('host').val() === auth.uid)))", **PICK},
        **NO,
    },
    # 관전석 8자리. 한 사람이 빈자리 하나를 차지한다.
    'viewers': {'$seat': {
        '.write': f"{ME} && $seat.matches(/^s[0-7]$/) && ((!data.exists() && newData.val() === auth.uid) || (!newData.exists() && (data.val() === auth.uid || data.parent().parent().child('host').val() === auth.uid)))",
        **v(text(6, 128))}},
    **NO,
}

new_host = "newData.parent().parent().child('rooms/' + $code + '/host').val() === auth.uid"
clean = f"({GONE} && ({HOST} || {GUEST} || {STALE} || {new_host}))"
lobby = {
    '.write': f"{ME} && ((newData.exists() && {new_host}) || {clean} || ({GONE} && {old("data.child('beat')")}))",
    '.validate': "newData.hasChildren(['v', 'hn', 'quick', 'phase', 'beat', 'made']) && $code.matches(/^[0-9]{4}$/)",
    'v': v(text(4, 16)), 'hn': NAME, 'gn': NAME, 'quick': v('newData.isBoolean()'), 'full': v('newData.isBoolean()'),
    'phase': v("newData.val() === 'wait' || newData.val() === 'fight'"), 'beat': v('newData.val() === now'), 'made': v('newData.isNumber() && newData.val() <= now + 5000'), **NO,
}
line = lambda: {'sdp': {'.validate': "newData.hasChildren(['n', 's'])", 'n': v(number(1, 1e6)), 's': v(text(1, 12000)), **NO}, 'relay': v(text(1, 6000)), **NO}
links = {
    # 연결 정보에는 인터넷 주소가 들어 있어서 두 선수만 읽을 수 있다.
    '.read': f"{ME} && ({HOST} || {GUEST})",
    '.write': f"{ME} && {clean}",
    'host': {'.write': f"{ME} && {HOST}", **line()},
    'guest': {'.write': f"{ME} && {GUEST}", **line()},
    **NO,
}
watch = {
    '.read': ME,
    # 관전 기록은 방장만 쓴다. 관전자는 아무것도 바꿀 수 없다.
    '.write': f"{ME} && {clean}",
    'n': {'.write': f"{ME} && {HOST}", **v(number(1, 1e6))},
    'over': {'.write': f"{ME} && {HOST}", **v('newData.isBoolean()')},
    'snap': {'.write': f"{ME} && {HOST}", '.validate': "newData.hasChildren(['f', 's'])", 'f': v(number(0, 1e6)), 's': v(text(10, 40000)), **NO},
    'in': {'.write': f"{ME} && {GONE} && {HOST}", '$k': {'.write': f"{ME} && {HOST}", **v("$k.matches(/^b[0-9]{5}$/) && " + text(4, 1200))}},
    **NO,
}
rules = {'rules': {
    '.read': False, '.write': False,
    'rooms': {'$code': rooms},
    'lobby': {'.read': f"{ME} && query.limitToLast <= 40", '.indexOn': ['made'], '$code': lobby},
    'links': {'$code': links},
    'watch': {'$code': watch},
}}
out = os.path.join(os.path.dirname(__file__), '..', 'firebase', 'database.rules.json')
open(out, 'w').write(json.dumps(rules, ensure_ascii=False, indent=2) + '\n')
