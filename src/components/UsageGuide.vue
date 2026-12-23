<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const emit = defineEmits(['close'])

const all = (selector) => [...document.querySelectorAll(selector)]
const inFirstCard = (selector) => {
  const card = document.querySelector('.event-card')
  return card ? [...card.querySelectorAll(selector)] : []
}

// 각 단계는 실제 화면 요소를 짚어 준다. targets 가 빈 배열이면(예: 결과가 없을 때) 설명만 보여 준다.
const steps = [
  {
    title: '이름으로 바로 찾기',
    body: '찾는 행사나 시설, 동네 이름을 여기에 입력하세요. 글자를 치는 대로 아래 목록이 바로 바뀝니다. 예: “스케이트”, “도서관”, “마포”.',
    targets: () => all('.search-box'),
  },
  {
    title: '계절 고르기',
    body: '보고 싶은 계절을 누르면 그 계절의 즐길 거리만 남습니다. “사계절”은 쉼터나 공공시설처럼 일 년 내내 이용할 수 있는 곳입니다. 다시 전부 보려면 “전체”를 누르세요.',
    targets: () => all('.season-tabs'),
  },
  {
    title: '우리 동네로 좁히기',
    body: '먼저 지역(서울·경기)을 고르면 시·군·구를 선택할 수 있습니다. 위치 권한을 허용했다면 지금 있는 동네가 자동으로 선택되어 있을 수 있어요.',
    targets: () => all('[data-guide="area"]'),
  },
  {
    title: '조건 더하기',
    body: '가격으로 무료나 원하는 금액대만 볼 수 있고, 활동 유형을 고르면 분류가 그 유형에 맞게 바뀝니다. 정렬은 가까운 일정순·지역순·이름순 중에서 고르세요.',
    targets: () => all('[data-guide="refine"]'),
  },
  {
    title: '결과 수와 저장한 곳',
    body: '지금 조건에 맞는 항목이 몇 개인지 여기에 나옵니다. “♥ 저장” 버튼을 누르면 내가 저장한 곳만 모아 볼 수 있고, 한 번 더 누르면 원래 목록으로 돌아옵니다.',
    targets: () => all('.result-actions'),
  },
  {
    title: '카드 읽는 법 ① 무엇이고 언제인지',
    body: '카드 하나가 행사나 시설 하나입니다. 왼쪽 위 배지는 계절이고, 그 아래로 지역·시군구·분류, 이름, 운영 기간이 차례로 적혀 있습니다.',
    targets: () => inFirstCard('.card-topline, .eyebrow, h3, .period'),
  },
  {
    title: '마음에 들면 저장',
    body: '카드 오른쪽 위의 ♡ 를 누르면 ♥ 로 바뀌며 저장됩니다. 다시 누르면 저장이 풀립니다. 저장한 곳은 이 기기에만 보관됩니다.',
    targets: () => inFirstCard('.favorite-button'),
  },
  {
    title: '카드 읽는 법 ② 요금과 특징',
    body: '굵은 글씨가 요금입니다. “요금 정보 확인”은 제공기관이 금액을 알려 주지 않은 경우예요. 그 아래 작은 꼬리표는 특징이고, 맨 아래에 주소가 나옵니다.',
    targets: () => inFirstCard('.price-row strong, .tags, .address'),
  },
  {
    title: '가기 전에 공식 정보 확인',
    body: '“자세히”나 “공식 원문 ↗”을 누르면 제공기관의 안내 페이지가 열립니다. 일정과 요금은 바뀔 수 있으니 방문 전에 꼭 확인하세요.',
    targets: () => inFirstCard('.price-row a, .source a'),
  },
  {
    title: '이것도 알아 두세요',
    body: '결과가 없으면 지금 걸린 조건이 버튼으로 나옵니다. 눌러서 하나씩 빼거나 “조건 모두 지우기”로 처음으로 돌아가세요. 목록 끝의 “더 보기”로 다음 항목을 불러오고, 이 안내는 맨 아래 “사용법”에서 다시 볼 수 있습니다.',
    targets: () => [],
  },
]

const SPOTLIGHT_PADDING = 6
const TOP_GAP = 76
const PANEL_GAP = 14

const index = ref(0)
const panel = ref(null)
const primaryButton = ref(null)
const spotlight = ref(null)
const step = computed(() => steps[index.value])
const isLast = computed(() => index.value === steps.length - 1)

const safeTop = () => parseFloat(getComputedStyle(document.body).paddingTop) || 0

const unionRect = (elements) => {
  const rects = elements.map((element) => element.getBoundingClientRect()).filter((rect) => rect.width && rect.height)
  if (!rects.length) return null
  const left = Math.min(...rects.map((rect) => rect.left))
  const top = Math.min(...rects.map((rect) => rect.top))
  const right = Math.max(...rects.map((rect) => rect.right))
  const bottom = Math.max(...rects.map((rect) => rect.bottom))
  return { left, top, width: right - left, height: bottom - top }
}

// 짚을 요소를 안내 카드 위쪽 빈 공간으로 끌어온 뒤, 그 자리에 강조 테두리를 맞춘다.
const place = (scroll = true) => {
  const elements = step.value.targets()
  let rect = unionRect(elements)
  if (!rect) {
    spotlight.value = null
    return
  }

  const top = safeTop() + TOP_GAP
  if (scroll) {
    window.scrollTo(0, Math.max(0, window.scrollY + rect.top - top))
    rect = unionRect(elements)
  }

  const panelTop = panel.value?.getBoundingClientRect().top ?? window.innerHeight
  const maxBottom = panelTop - PANEL_GAP
  const y = Math.max(rect.top - SPOTLIGHT_PADDING, safeTop() + 8)
  const x = Math.max(rect.left - SPOTLIGHT_PADDING, 4)
  spotlight.value = {
    top: `${y}px`,
    left: `${x}px`,
    width: `${Math.min(rect.width + SPOTLIGHT_PADDING * 2, window.innerWidth - x - 4)}px`,
    height: `${Math.max(24, Math.min(rect.top + rect.height + SPOTLIGHT_PADDING, maxBottom) - y)}px`,
  }
}

const close = () => emit('close')
const next = () => (isLast.value ? close() : (index.value += 1))
const previous = () => { if (index.value > 0) index.value -= 1 }

const onKeydown = (event) => {
  if (event.key === 'Escape') close()
  if (event.key === 'ArrowRight' && !isLast.value) index.value += 1
  if (event.key === 'ArrowLeft') previous()
}
const onResize = () => place(true)

watch(index, async () => {
  await nextTick()
  place()
})

onMounted(async () => {
  document.body.classList.add('guide-open')
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
  await nextTick()
  place()
  primaryButton.value?.focus({ preventScroll: true })
})

onUnmounted(() => {
  document.body.classList.remove('guide-open')
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  window.scrollTo(0, 0)
})
</script>

<template>
  <div class="guide-overlay" :class="{ dim: !spotlight }" role="dialog" aria-modal="true" aria-labelledby="guide-title">
    <div v-if="spotlight" class="guide-spotlight" :style="spotlight" aria-hidden="true"></div>
    <div ref="panel" class="guide-panel">
      <div class="guide-topline">
        <p class="guide-kicker">사용법 {{ index + 1 }} / {{ steps.length }}</p>
        <button class="guide-skip" type="button" @click="close">{{ isLast ? '닫기' : '건너뛰기' }}</button>
      </div>
      <h2 id="guide-title" aria-live="polite">{{ step.title }}</h2>
      <p class="guide-body">{{ step.body }}</p>
      <div class="guide-progress" aria-hidden="true">
        <span :style="{ width: `${((index + 1) / steps.length) * 100}%` }"></span>
      </div>
      <div class="guide-actions">
        <button class="guide-previous" type="button" :disabled="index === 0" @click="previous">이전</button>
        <button ref="primaryButton" class="guide-next" type="button" @click="next">{{ isLast ? '시작하기' : '다음' }}</button>
      </div>
    </div>
  </div>
</template>
