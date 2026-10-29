import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
import { startLiveUpdate } from './services/liveUpdate.js'
import { Capacitor } from '@capacitor/core'

if (Capacitor.getPlatform() === 'ios') document.body.classList.add('is-ios')
createApp(App).mount('#app')
void startLiveUpdate()
