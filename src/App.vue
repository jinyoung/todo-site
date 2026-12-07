<script setup>
// todo-app/frontend/src/App.vue 를 복사해 온 것입니다. 바뀐 점:
// - api.js 가 서버 대신 이 브라우저(localStorage)에 저장합니다. 함수 모양은 같습니다.
// - 화면 글자는 한국어(src/content.ko.json 의 app 항목)입니다.
// - 랜딩 페이지 안에 들어가므로 <main>·<h1> 대신 <div> 이고, autofocus 대신 focusInput() 을 내보냅니다.
// - 한글 조합 중 Enter 를 Safari 에서도 막도록 keyCode 229 도 확인합니다.
// - 다른 탭에서 목록을 바꾸면(storage 이벤트) 다시 불러옵니다.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, STORAGE_KEY } from './api.js'
import TodoItem from './components/TodoItem.vue'
import copy from './content.ko.json'
import { fill } from './fill.js'

const ui = copy.app
const FILTERS = [
  { key: 'all', label: ui.filters.all },
  { key: 'active', label: ui.filters.active },
  { key: 'done', label: ui.filters.done },
]
const EMPTY_TEXT = ui.empty

const todos = ref([])
const newTitle = ref('')
const filter = ref('all')
const loading = ref(true)
const adding = ref(false)
const error = ref('')
const input = ref(null)

const remaining = computed(() => todos.value.filter((t) => !t.done).length)
const visibleTodos = computed(() => {
  if (filter.value === 'active') return todos.value.filter((t) => !t.done)
  if (filter.value === 'done') return todos.value.filter((t) => t.done)
  return todos.value
})

// Runs an API action; shows its error in the banner. Returns true on success.
async function run(action) {
  error.value = ''
  try {
    await action()
    return true
  } catch (e) {
    error.value = e.message || ui.errors.storage
    return false
  }
}

function replace(updated) {
  const i = todos.value.findIndex((t) => t.id === updated.id)
  if (i !== -1) todos.value[i] = updated
}

async function load() {
  loading.value = true
  await run(async () => {
    todos.value = await api.list()
  })
  loading.value = false
}

async function addTodo() {
  const title = newTitle.value.trim()
  if (!title || adding.value) return
  adding.value = true
  await run(async () => {
    todos.value.push(await api.create(title))
    newTitle.value = ''
  })
  adding.value = false
}

function ignoreWhileComposing(e) {
  // The Enter that commits Korean/Japanese/Chinese IME input must not submit,
  // otherwise the last syllable is lost or the todo is added twice.
  // Safari fires that keydown after compositionend (isComposing is false there),
  // but still reports keyCode 229, so check both.
  if (e.isComposing || e.keyCode === 229) e.preventDefault()
}

async function toggle(todo) {
  const done = !todo.done
  todo.done = done // optimistic, so the checkbox and the count update at once
  const ok = await run(async () => replace(await api.update(todo.id, { done })))
  if (!ok) todo.done = !done
}

async function rename(todo, title) {
  await run(async () => replace(await api.update(todo.id, { title })))
}

async function remove(todo) {
  await run(async () => {
    await api.remove(todo.id)
    todos.value = todos.value.filter((t) => t.id !== todo.id)
  })
}

// 다른 탭에서 같은 목록을 바꾸면 이 탭도 맞춰 다시 불러옵니다.
function onStorage(e) {
  if (e.key === STORAGE_KEY || e.key === null) load()
}

function focusInput() {
  input.value?.focus({ preventScroll: true })
}
defineExpose({ focusInput })

onMounted(() => {
  load()
  window.addEventListener('storage', onStorage)
})
onBeforeUnmount(() => window.removeEventListener('storage', onStorage))
</script>

<template>
  <div class="todo-app">
    <div class="card">
      <form class="new" @submit.prevent="addTodo">
        <input
          ref="input"
          v-model="newTitle"
          class="new-input"
          :placeholder="ui.placeholder"
          :aria-label="ui.inputLabel"
          maxlength="200"
          enterkeyhint="done"
          @keydown.enter="ignoreWhileComposing"
        />
        <button type="submit" class="add" :disabled="adding">{{ ui.add }}</button>
      </form>

      <div v-if="error" class="error" role="alert">
        <span>{{ error }}</span>
        <button type="button" class="link" @click="load">{{ ui.retry }}</button>
        <button type="button" class="link" :aria-label="ui.dismiss" @click="error = ''">×</button>
      </div>

      <p v-if="loading" class="muted">{{ ui.loading }}</p>
      <template v-else>
        <ul v-if="visibleTodos.length" class="list">
          <TodoItem
            v-for="todo in visibleTodos"
            :key="todo.id"
            :todo="todo"
            @toggle="toggle(todo)"
            @rename="(title) => rename(todo, title)"
            @remove="remove(todo)"
          />
        </ul>
        <p v-else class="muted">{{ EMPTY_TEXT[filter] }}</p>

        <footer v-if="todos.length" class="footer">
          <span class="count" aria-live="polite">{{ fill(ui.remaining, { n: remaining }) }}</span>
          <div class="filters" role="group" :aria-label="ui.filtersLabel">
            <button
              v-for="f in FILTERS"
              :key="f.key"
              type="button"
              class="filter"
              :class="{ active: filter === f.key }"
              :aria-pressed="filter === f.key"
              @click="filter = f.key"
            >
              {{ f.label }}
            </button>
          </div>
        </footer>
      </template>
    </div>

    <p class="hint">{{ ui.hint }}</p>
  </div>
</template>

<style scoped>
.todo-app {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
}

.card {
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e6e8ef;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.06), 0 12px 32px rgba(16, 24, 40, 0.08);
  overflow: hidden;
  text-align: left;
}

.new {
  display: flex;
  gap: 8px;
  padding: 14px 16px;
  border-bottom: 1px solid #eef0f3;
}
.new-input {
  flex: 1;
  min-width: 0;
  font: inherit;
  font-size: 16px; /* 16px 미만이면 iOS 가 입력할 때 화면을 확대합니다 */
  padding: 10px 12px;
  border: 1px solid #c9ced8;
  border-radius: 8px;
  color: inherit;
  background: #fff;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.new-input::placeholder {
  color: #6b7280;
}
.new-input:focus {
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2);
}
.add {
  font: inherit;
  font-weight: 600;
  padding: 0 18px;
  min-height: 44px;
  border: none;
  border-radius: 8px;
  background: #4f46e5;
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
}
.add:hover {
  background: #4338ca;
}
.add:focus-visible {
  outline: 3px solid rgba(79, 70, 229, 0.35);
  outline-offset: 2px;
}
.add:disabled {
  opacity: 0.6;
  cursor: default;
}

.error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #fdecec;
  color: #b91c1c;
  font-size: 14px;
}
.error span {
  flex: 1;
}
.link {
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 4px;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.muted {
  margin: 0;
  padding: 28px 16px;
  text-align: center;
  color: #5f6673;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-top: 1px solid #eef0f3;
  background: #fafbfc;
  font-size: 14px;
  color: #4b5563;
}
.filters {
  display: flex;
  gap: 4px;
}
.filter {
  font: inherit;
  padding: 6px 14px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: none;
  color: inherit;
  cursor: pointer;
}
.filter:hover {
  border-color: #c9ced8;
}
.filter.active {
  border-color: #4f46e5;
  color: #4338ca;
  font-weight: 600;
}

.hint {
  margin: 14px 0 0;
  text-align: center;
  font-size: 13px;
  color: #5f6673;
}
</style>
