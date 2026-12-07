// "{productName}"처럼 중괄호로 감싼 자리표시를 값으로 바꿉니다. 값이 없는 자리표시는 그대로 둡니다.
export function fill(text, vars = {}) {
  return String(text).replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match))
}
