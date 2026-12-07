// todo-app/frontend/src/api.js 와 같은 모양(list · create · update · remove, 모두 Promise)이지만
// 서버 대신 이 브라우저의 localStorage 에 저장합니다. GitHub Pages 는 정적 호스팅이라
// 백엔드를 둘 수 없기 때문입니다. 할 일 객체 모양도 백엔드와 같습니다:
//   { id: 1, title: '우유 사기', done: false, created_at: '2026-12-07T04:25:27Z' }
//
// 호출할 때마다 저장소를 새로 읽고 고친 뒤 다시 씁니다. 그래서 같은 페이지를 탭 두 개로
// 열어 두어도 한쪽의 변경을 다른 쪽이 덮어쓰지 않습니다.

import copy from './content.ko.json'

// 이름이 바뀌어도 저장된 목록을 잃지 않도록 제품 이름과 무관한 고정 키를 씁니다.
export const STORAGE_KEY = 'todo-site.todos.v1'

function fail(message) {
  return new Error(message)
}

function read() {
  let raw
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    throw fail(copy.app.errors.storage)
  }
  if (!raw) return { nextId: 1, todos: [] }
  try {
    const data = JSON.parse(raw)
    if (Array.isArray(data.todos) && Number.isInteger(data.nextId)) return data
  } catch {
    // 손상된 값은 빈 목록으로 다시 시작합니다.
  }
  return { nextId: 1, todos: [] }
}

function write(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 저장 공간이 꽉 찼거나 브라우저가 저장을 막은 경우
    throw fail(copy.app.errors.storage)
  }
}

function cleanTitle(title) {
  const trimmed = typeof title === 'string' ? title.trim() : ''
  if (!trimmed) throw fail(copy.app.errors.emptyTitle)
  return trimmed
}

// 백엔드처럼 초 단위 UTC ISO 문자열(예: 2026-12-07T04:25:27Z)
function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
}

// 결과를 복사해서 돌려줍니다. 호출한 쪽이 객체를 바꿔도 저장된 값은 그대로입니다.
const clone = (value) => JSON.parse(JSON.stringify(value))

// 예외를 Promise 거절로 바꿔, fetch 를 쓰던 원래 api.js 와 똑같이 await 로 다룰 수 있게 합니다.
const async = (fn) => (...args) => new Promise((resolve) => resolve(fn(...args)))

export const api = {
  list: async(() => clone(read().todos)),

  create: async((title) => {
    const data = read()
    const todo = { id: data.nextId, title: cleanTitle(title), done: false, created_at: now() }
    data.todos.push(todo)
    data.nextId += 1
    write(data)
    return clone(todo)
  }),

  update: async((id, changes = {}) => {
    const data = read()
    const todo = data.todos.find((t) => t.id === id)
    if (!todo) throw fail(copy.app.errors.notFound)
    if ('title' in changes) todo.title = cleanTitle(changes.title)
    if ('done' in changes) todo.done = Boolean(changes.done)
    write(data)
    return clone(todo)
  }),

  remove: async((id) => {
    const data = read()
    const before = data.todos.length
    data.todos = data.todos.filter((t) => t.id !== id)
    if (data.todos.length === before) throw fail(copy.app.errors.notFound)
    write(data)
    return null
  }),
}
