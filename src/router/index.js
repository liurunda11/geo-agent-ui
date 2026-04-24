import { createRouter, createWebHistory } from 'vue-router'
import Workspace from '../views/Workspace.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', component: Workspace }],
})

export default router
