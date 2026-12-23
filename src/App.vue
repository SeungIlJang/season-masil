<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import EventCard from './components/EventCard.vue'
import UsageGuide from './components/UsageGuide.vue'
import { sampleEvents } from './data/sampleEvents'
import { canonicalDistrictFor, DISTRICTS_BY_REGION } from './data/regions'
import { fetchEvents } from './services/apiConfig'
import { initializeAds, markAdContentReady, showAdPrivacyOptions } from './services/adMob'
import { locateAdministrativeArea } from './services/currentLocation'
import { openEventDetail } from './services/externalLinks'

const seasons = ['전체', '봄', '여름', '가을', '겨울', '사계절']
const selectedSeason = ref('전체')
const selectedRegion = ref('전체')
const selectedDistrict = ref('전체')
const priceLimit = ref('전체')
const query = ref('')
const selectedActivityType = ref('전체')
const selectedCategory = ref('전체')
const sortMode = ref('date')
const favoriteOnly = ref(false)
const favorites = ref(new Set(JSON.parse(localStorage.getItem('season-masil-favorites') || '[]')))
const visibleCount = ref(24)
const events = ref([])
const loading = ref(true)
const loadingSeconds = ref(0)
const loadError = ref(false)
const adPrivacyOptionsRequired = ref(false)
// 사용법 가이드: 처음 한 번만 자동으로 띄우고, 이후에는 푸터의 "사용법" 으로 다시 볼 수 있다.
const GUIDE_SEEN_KEY = 'season-masil-guide-seen'
const guideOpen = ref(false)
const closeGuide = () => {
  guideOpen.value = false
  localStorage.setItem(GUIDE_SEEN_KEY, '1')
}
const usingSamples = computed(() => !events.value.length)
const loadingMessage = computed(() => {
  if (loadingSeconds.value >= 8) return '공공기관 응답을 기다리고 있어요. 조금만 더 기다려 주세요.'
  if (loadingSeconds.value >= 3) return '서울·경기 행사와 시설 정보를 모으고 있어요.'
  return '최신 계절 정보를 불러오고 있어요.'
})

let loadingTimer

onMounted(async () => {
  loadingTimer = window.setInterval(() => {
    loadingSeconds.value += 1
  }, 1000)

  void initializeAds().then((required) => {
    adPrivacyOptionsRequired.value = required
  })
  void setFromCurrentLocation()

  try {
    const payload = await fetchEvents()
    events.value = payload.events
    loadError.value = Boolean(payload.errors?.length)
    if (loadError.value) console.warn('일부 공식 데이터 출처 로드 실패:', payload.errors)
  } catch (error) {
    loadError.value = true
    console.error('공식 데이터 로드 실패:', error)
  } finally {
    loading.value = false
    window.clearInterval(loadingTimer)
    // 로딩 화면이 걷히고 목록이 나온 뒤에만 배너를 띄운다.
    void markAdContentReady()
    if (!localStorage.getItem(GUIDE_SEEN_KEY)) guideOpen.value = true
  }
})

onUnmounted(() => window.clearInterval(loadingTimer))

const allEvents = computed(() => (events.value.length ? events.value : sampleEvents))

// 분류 목록은 고른 활동 유형에 속한 것만 보여 준다. 서로 안 맞는 조합(결과 0건)을 고를 수 없게 한다.
const categories = computed(() => [
  '전체',
  ...[...new Set(allEvents.value
    .filter((event) => selectedActivityType.value === '전체' || activityTypeFor(event) === selectedActivityType.value)
    .map((event) => event.category))]
    .sort((a, b) => a.localeCompare(b, 'ko')),
])

const districts = computed(() => DISTRICTS_BY_REGION[selectedRegion.value] || [])

const activityTypes = ['전체', '공연·관람', '체험·액티비티', '축제·행사', '쉼터·편의', '기타']

const activityTypeFor = (event) => {
  const value = [event.category, event.title, ...(event.tags || [])].filter(Boolean).join(' ')
  if (/축제|행사|페스티벌/.test(value)) return '축제·행사'
  if (/교육|체험|물놀이|체육|운동|수영|스케이트|썰매|레저|캠핑|놀이터/.test(value)) return '체험·액티비티'
  if (/전시|미술|공연|클래식|국악|콘서트|연극|무용|뮤지컬|오페라|영화|독주|독창|박물관|미술관/.test(value)) return '공연·관람'
  if (/쉼터|공공시설|공유공간|주차장/.test(value)) return '쉼터·편의'
  return '기타'
}

const filteredEvents = computed(() => allEvents.value.filter((event) => {
  const seasonMatch = selectedSeason.value === '전체' || event.season === selectedSeason.value
  const regionMatch = selectedRegion.value === '전체' || event.region === selectedRegion.value
  const districtMatch = selectedDistrict.value === '전체'
    || canonicalDistrictFor(event.region, event.district) === selectedDistrict.value
  const priceMatch = priceLimit.value === '전체'
    || (priceLimit.value === '무료' && event.price === 0)
    || (priceLimit.value === 'under5000' && event.price !== null && event.price < 5000)
    || (priceLimit.value === '5000to10000' && event.price !== null && event.price >= 5000 && event.price < 10000)
    || (priceLimit.value === '10000to20000' && event.price !== null && event.price >= 10000 && event.price < 20000)
    || (priceLimit.value === 'min20000' && event.price !== null && event.price >= 20000)
  const normalizedQuery = query.value.trim().toLowerCase()
  const activityTypeMatch = selectedActivityType.value === '전체' || activityTypeFor(event) === selectedActivityType.value
  const categoryMatch = selectedCategory.value === '전체' || event.category === selectedCategory.value
  const favoriteMatch = !favoriteOnly.value || favorites.value.has(event.id)
  const queryMatch = !normalizedQuery
    || [event.title, event.category, event.district, event.address, ...(event.tags || [])]
      .filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedQuery))

  return seasonMatch && regionMatch && districtMatch && priceMatch && activityTypeMatch && categoryMatch && favoriteMatch && queryMatch
}).sort((a, b) => {
  if (sortMode.value === 'name') return a.title.localeCompare(b.title, 'ko')
  if (sortMode.value === 'region') return `${a.region}${a.district}${a.title}`.localeCompare(`${b.region}${b.district}${b.title}`, 'ko')
  return (a.startDate || '99999999').localeCompare(b.startDate || '99999999')
}))

const displayedEvents = computed(() => filteredEvents.value.slice(0, visibleCount.value))

const toggleFavorite = (id) => {
  const next = new Set(favorites.value)
  next.has(id) ? next.delete(id) : next.add(id)
  favorites.value = next
  localStorage.setItem('season-masil-favorites', JSON.stringify([...next]))
}

// 현재 위치로 지역을 자동 선택한다. 위치 확인은 몇 초씩 걸리므로,
// - 그사이 사용자가 조건을 하나라도 바꿨으면 덮어쓰지 않고
// - 데이터가 온 뒤에, 결과가 있는 범위까지만(시·군·구 → 지역 → 적용 안 함) 적용한다.
let filtersTouched = false
let locatedArea = null

const markFiltersTouched = () => { filtersTouched = true }

const applyLocatedArea = () => {
  if (!locatedArea || loading.value) return
  const { region, district } = locatedArea
  locatedArea = null
  if (filtersTouched) return

  const hasEvents = (targetDistrict) => allEvents.value.some((event) => event.region === region
    && (!targetDistrict || canonicalDistrictFor(event.region, event.district) === targetDistrict))
  if (!hasEvents()) return
  selectedRegion.value = region
  selectedDistrict.value = hasEvents(district) ? district : '전체'
}

const setFromCurrentLocation = async () => {
  try {
    const area = await locateAdministrativeArea({ requestPermission: true })
    if (!area) return
    locatedArea = area
    applyLocatedArea()
  } catch {
    // 권한 거부나 위치 확인 실패 시 수동 지역 선택을 그대로 유지합니다.
  }
}

watch(loading, applyLocatedArea)

watch(selectedRegion, () => {
  if (!districts.value.includes(selectedDistrict.value)) selectedDistrict.value = '전체'
})

watch(selectedActivityType, () => {
  if (!categories.value.includes(selectedCategory.value)) selectedCategory.value = '전체'
})

// 한글은 조합 중에 v-model 이 갱신되지 않아 마지막 글자가 검색에 빠진다. input 이벤트로 직접 받는다.
const onQueryInput = (event) => {
  query.value = event.target.value
  markFiltersTouched()
}

const priceLabels = {
  무료: '무료',
  under5000: '5천 원 미만',
  '5000to10000': '5천 원 ~ 1만 원',
  '10000to20000': '1만 원 ~ 2만 원',
  min20000: '2만 원 이상',
}

// 지금 걸려 있는 조건. 결과가 없을 때 무엇 때문인지 보여 주고 하나씩 지울 수 있게 한다.
const activeFilters = computed(() => [
  query.value.trim() && { label: `검색: ${query.value.trim()}`, clear: () => { query.value = '' } },
  selectedSeason.value !== '전체' && { label: selectedSeason.value, clear: () => { selectedSeason.value = '전체' } },
  selectedDistrict.value !== '전체' && { label: selectedDistrict.value, clear: () => { selectedDistrict.value = '전체' } },
  selectedRegion.value !== '전체' && { label: selectedRegion.value, clear: () => { selectedRegion.value = '전체' } },
  priceLimit.value !== '전체' && { label: priceLabels[priceLimit.value], clear: () => { priceLimit.value = '전체' } },
  selectedActivityType.value !== '전체' && { label: selectedActivityType.value, clear: () => { selectedActivityType.value = '전체' } },
  selectedCategory.value !== '전체' && { label: selectedCategory.value, clear: () => { selectedCategory.value = '전체' } },
  favoriteOnly.value && { label: '저장한 곳만', clear: () => { favoriteOnly.value = false } },
].filter(Boolean))

const clearAllFilters = () => {
  markFiltersTouched()
  query.value = ''
  selectedSeason.value = '전체'
  selectedRegion.value = '전체'
  selectedDistrict.value = '전체'
  priceLimit.value = '전체'
  selectedActivityType.value = '전체'
  selectedCategory.value = '전체'
  favoriteOnly.value = false
}

watch([selectedSeason, selectedRegion, selectedDistrict, priceLimit, selectedActivityType, selectedCategory, sortMode, favoriteOnly, query], () => {
  visibleCount.value = 24
})
</script>

<template>
  <Transition name="loading-fade">
    <div v-if="loading" class="loading-overlay" role="status" aria-live="polite" aria-atomic="true">
      <div class="loading-panel">
        <span class="loading-brand-mark" aria-hidden="true">모</span>
        <p class="loading-kicker">MODU'S SEASON MASIL</p>
        <h2>모두의 시즌마실</h2>
        <div
          class="loading-progress"
          role="progressbar"
          aria-label="시즌마실 데이터 불러오는 중"
          aria-valuetext="공공데이터를 불러오는 중"
        >
          <span class="loading-progress-bar" aria-hidden="true"></span>
        </div>
        <p class="loading-message">{{ loadingMessage }}</p>
      </div>
    </div>
  </Transition>

  <Transition name="loading-fade">
    <UsageGuide v-if="guideOpen" @close="closeGuide" />
  </Transition>

  <div class="page-shell">
    <header class="site-header">
      <a class="brand" href="#" aria-label="모두의 시즌마실 홈">
        <span class="brand-mark">모</span>
        <span>모두의 시즌마실</span>
      </a>
      <span class="beta">서울 · 경기 베타</span>
    </header>

    <main :aria-busy="loading">
      <section class="hero">
        <p class="hero-kicker">MODU'S SEASON MASIL</p>
        <h1>
          <span class="hero-title-line">이번 계절,</span>
          <em>
            <span class="hero-title-line">우리 동네 공공</span>
            <span class="hero-title-line">즐길 거리</span>
          </em>
        </h1>
        <p class="hero-copy">흩어져 있던 공공 물놀이장, 축제, 생태체험, 스케이트장과 쉼터를 가격·기간과 함께 찾아보세요.</p>

        <label class="search-box">
          <span aria-hidden="true">⌕</span>
          <input :value="query" type="search" placeholder="행사, 시설, 지역을 검색하세요" @input="onQueryInput" />
        </label>
      </section>

      <section class="filters" aria-label="검색 필터" @change="markFiltersTouched" @click="markFiltersTouched">
        <div class="season-tabs">
          <button
            v-for="season in seasons"
            :key="season"
            type="button"
            :class="{ active: selectedSeason === season }"
            @click="selectedSeason = season"
          >
            {{ season }}
          </button>
        </div>
        <div class="select-filters">
          <label data-guide="area">
            <span>지역</span>
            <select v-model="selectedRegion">
              <option>전체</option>
              <option>서울</option>
              <option>경기</option>
            </select>
          </label>
          <label data-guide="area">
            <span>시·군·구</span>
            <select v-model="selectedDistrict" :disabled="selectedRegion === '전체'">
              <option value="전체">{{ selectedRegion === '전체' ? '지역을 먼저 선택하세요' : '전체' }}</option>
              <option v-for="district in districts" :key="district">{{ district }}</option>
            </select>
          </label>
          <label data-guide="refine">
            <span>가격</span>
            <select v-model="priceLimit">
              <option value="전체">전체</option>
              <option value="무료">무료</option>
              <option value="under5000">5천 원 미만</option>
              <option value="5000to10000">5천 원 이상 ~ 1만 원 미만</option>
              <option value="10000to20000">1만 원 이상 ~ 2만 원 미만</option>
              <option value="min20000">2만 원 이상</option>
            </select>
          </label>
          <label data-guide="refine">
            <span>활동 유형</span>
            <select v-model="selectedActivityType">
              <option v-for="activityType in activityTypes" :key="activityType">{{ activityType }}</option>
            </select>
          </label>
          <label data-guide="refine">
            <span>분류</span>
            <select v-model="selectedCategory">
              <option v-for="category in categories" :key="category">{{ category }}</option>
            </select>
          </label>
          <label data-guide="refine">
            <span>정렬</span>
            <select v-model="sortMode">
              <option value="date">가까운 일정</option>
              <option value="region">지역순</option>
              <option value="name">이름순</option>
            </select>
          </label>
        </div>
      </section>

      <section id="results" class="results">
        <div class="section-heading">
          <div>
            <p class="eyebrow">CURATED FOR THE SEASON</p>
            <h2>지금 살펴볼 곳</h2>
          </div>
          <div class="result-actions">
            <button type="button" :class="{ active: favoriteOnly }" @click="favoriteOnly = !favoriteOnly; markFiltersTouched()">
              ♥ 저장 {{ favorites.size }}
            </button>
            <span>{{ loading ? '불러오는 중' : `${filteredEvents.length}개 결과` }}</span>
          </div>
        </div>

        <p v-if="loading" class="loading-state">{{ loadingMessage }}</p>
        <div v-else-if="filteredEvents.length" class="event-grid">
          <EventCard
            v-for="event in displayedEvents"
            :key="event.id"
            :event="event"
            :favorite="favorites.has(event.id)"
            @toggle-favorite="toggleFavorite"
            @open-detail="openEventDetail"
          />
        </div>
        <div v-else class="empty-state">
          <p>조건에 맞는 항목이 없습니다.</p>
          <template v-if="activeFilters.length">
            <p class="empty-hint">지금 걸린 조건입니다. 눌러서 하나씩 빼 보세요.</p>
            <ul class="active-filters" aria-label="적용된 조건">
              <li v-for="filter in activeFilters" :key="filter.label">
                <button type="button" :aria-label="`${filter.label} 조건 빼기`" @click="filter.clear(); markFiltersTouched()">{{ filter.label }} ✕</button>
              </li>
            </ul>
            <button class="clear-filters" type="button" @click="clearAllFilters">조건 모두 지우기</button>
          </template>
        </div>
        <p v-if="usingSamples && !loading" class="data-notice">
          공식 데이터 연결이 원활하지 않아 예시 항목을 표시하고 있습니다. 잠시 후 다시 시도해 주세요.
        </p>
        <p v-else-if="!loading" class="data-notice">
          TourAPI, 서울 열린데이터광장, 생활안전지도, 공유누리의 공식 정보를 표시합니다. 방문 전 제공기관 정보를 다시 확인하세요.
          <span v-if="loadError"> 일부 출처의 정보는 일시적으로 표시되지 않을 수 있습니다.</span>
        </p>
        <p v-if="!loading" class="data-notice">
          본 앱은 정부기관 또는 공공기관을 대표하지 않으며, 각 카드의 ‘공식 원문’ 링크에서 제공기관의 최신 정보를 확인할 수 있습니다.
        </p>
        <button
          v-if="!loading && displayedEvents.length < filteredEvents.length"
          class="load-more"
          type="button"
          @click="visibleCount += 24"
        >더 보기 ({{ filteredEvents.length - displayedEvents.length }}개 남음)</button>
      </section>
    </main>
    <footer class="site-footer">
      <span>모두의 시즌마실 · 공공데이터 기반 베타</span>
      <nav aria-label="서비스 안내">
        <button type="button" @click="guideOpen = true">사용법</button>
        <a href="/data-sources.html">데이터 출처</a>
        <a href="/privacy.html">개인정보처리방침</a>
        <button v-if="adPrivacyOptionsRequired" type="button" @click="showAdPrivacyOptions">광고 개인정보 설정</button>
      </nav>
    </footer>
  </div>
</template>
