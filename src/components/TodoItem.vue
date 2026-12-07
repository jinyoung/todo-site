<script setup>
// todo-app/frontend/src/components/TodoItem.vue 를 복사해 온 것입니다.
// 바뀐 점: 화면 글자를 한국어(src/content.ko.json 의 app 항목)로 바꾸고, 글자 대비를 높였고,
// 한글 조합 중 Enter 를 Safari 에서도 무시하도록 keyCode 229 도 확인합니다.
import { nextTick, ref } from 'vue'
import copy from '../content.ko.json'
import { fill } from '../fill.js'

const ui = copy.app

const props = defineProps({
  todo: { type: Object, required: true },
})
const emit = defineEmits(['toggle', 'rename', 'remove'])

const editing = ref(false)
const draft = ref('')
const editInput = ref(null)

async function startEdit() {
  draft.value = props.todo.title
  editing.value = true
  await nextTick()
  editInput.value?.focus()
  editInput.value?.select()
}

function saveEdit() {
  if (!editing.value) return
  editing.value = false
  const title = draft.value.trim()
  // An empty title is rejected by the API, so just keep the old one.
  if (title && title !== props.todo.title) emit('rename', title)
}

function cancelEdit() {
  editing.value = false
}

function onEditEnter(e) {
  // Ignore the Enter that commits Korean/Japanese/Chinese IME composition
  // (Safari reports it with isComposing false but keyCode 229).
  if (e.isComposing || e.keyCode === 229) return
  saveEdit()
}
</script>

<template>
  <li class="item" :class="{ done: todo.done }">
    <input
      type="checkbox"
      class="toggle"
      :checked="todo.done"
      :aria-label="fill(todo.done ? ui.toggleOff : ui.toggleOn, { title: todo.title })"
      @change="emit('toggle')"
    />

    <input
      v-if="editing"
      ref="editInput"
      v-model="draft"
      class="edit"
      :aria-label="ui.editLabel"
      maxlength="200"
      @keydown.enter="onEditEnter"
      @keydown.esc="cancelEdit"
      @blur="saveEdit"
    />
    <span v-else class="title" :title="ui.editHint" @dblclick="startEdit">
      {{ todo.title }}
    </span>

    <div v-if="!editing" class="actions">
      <button type="button" class="icon" :aria-label="ui.edit" :title="ui.edit" @click="startEdit">✎</button>
      <button
        type="button"
        class="icon danger"
        :aria-label="ui.delete"
        :title="ui.delete"
        @click="emit('remove')"
      >
        ×
      </button>
    </div>
  </li>
</template>

<style scoped>
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid #eef0f3;
  min-height: 52px;
}
.item:last-child {
  border-bottom: none;
}

.toggle {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  accent-color: #4f46e5;
  cursor: pointer;
}

.title {
  flex: 1;
  min-width: 0;
  word-break: break-word;
  cursor: text;
  line-height: 1.45;
}
.done .title {
  color: #6b7280;
  text-decoration: line-through;
}

.edit {
  flex: 1;
  min-width: 0;
  font: inherit;
  font-size: 16px;
  padding: 6px 8px;
  border: 1px solid #4f46e5;
  border-radius: 6px;
  outline: none;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2);
}

.actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.15s;
}
.item:hover .actions,
.item:focus-within .actions {
  opacity: 1;
}
/* Touch screens have no hover: always show the buttons. */
@media (hover: none) {
  .actions {
    opacity: 1;
  }
}

.icon {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #4b5563;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.icon:hover {
  background: #f1f2f6;
  color: #111827;
}
.icon:focus-visible {
  outline: 2px solid #4f46e5;
  outline-offset: 1px;
}
.icon.danger:hover {
  background: #fdecec;
  color: #b91c1c;
}
</style>
