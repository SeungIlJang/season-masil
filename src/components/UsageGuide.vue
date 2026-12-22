<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const emit = defineEmits(['close'])

const steps = [
  {
    title: '계절과 지역부터 골라요',
    body: '계절 탭을 누르고 지역과 시·군·구를 고르면 우리 동네 즐길 거리만 볼 수 있어요. 위치 권한을 허용하면 지금 있는 지역이 자동으로 선택됩니다.',
  },
  {
    title: '조건으로 좁혀 보세요',
    body: '가격, 활동 유형, 분류로 걸러 내고 가까운 일정순·지역순·이름순으로 정렬할 수 있어요. 찾는 곳이 있다면 검색창에 행사나 시설 이름을 입력하세요.',
  },
  {
    title: '마음에 드는 곳은 저장',
    body: '카드의 ♡ 를 누르면 저장됩니다. 목록 위의 “♥ 저장” 버튼을 누르면 저장한 곳만 모아 볼 수 있어요.',
  },
  {
    title: '가기 전에 공식 정보 확인',
    body: '“자세히”나 “공식 원문 ↗”을 누르면 제공기관 페이지가 열립니다. 일정과 요금은 바뀔 수 있으니 방문 전에 꼭 확인하세요.',
  },
]

const index = ref(0)
const primaryButton = ref(null)
const step = computed(() => steps[index.value])
const isLast = computed(() => index.value === steps.length - 1)

const close = () => emit('close')
const next = () => (isLast.value ? close() : (index.value += 1))
const previous = () => { if (index.value > 0) index.value -= 1 }

const onKeydown = (event) => {
  if (event.key === 'Escape') close()
  if (event.key === 'ArrowRight' && !isLast.value) index.value += 1
  if (event.key === 'ArrowLeft') previous()
}

onMounted(async () => {
  document.body.classList.add('guide-open')
  window.addEventListener('keydown', onKeydown)
  await nextTick()
  primaryButton.value?.focus()
})

onUnmounted(() => {
  document.body.classList.remove('guide-open')
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="guide-overlay" role="dialog" aria-modal="true" aria-labelledby="guide-title" @click.self="close">
    <div class="guide-panel">
      <div class="guide-topline">
        <p class="guide-kicker">사용법 {{ index + 1 }} / {{ steps.length }}</p>
        <button class="guide-skip" type="button" @click="close">{{ isLast ? '닫기' : '건너뛰기' }}</button>
      </div>
      <span class="guide-number" aria-hidden="true">{{ index + 1 }}</span>
      <h2 id="guide-title" aria-live="polite">{{ step.title }}</h2>
      <p class="guide-body">{{ step.body }}</p>
      <div class="guide-dots" aria-hidden="true">
        <span v-for="(item, dotIndex) in steps" :key="item.title" :class="{ active: dotIndex === index }"></span>
      </div>
      <div class="guide-actions">
        <button class="guide-previous" type="button" :disabled="index === 0" @click="previous">이전</button>
        <button ref="primaryButton" class="guide-next" type="button" @click="next">{{ isLast ? '시작하기' : '다음' }}</button>
      </div>
    </div>
  </div>
</template>
