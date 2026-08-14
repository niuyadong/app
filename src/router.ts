import { createRouter, createWebHashHistory } from "vue-router";
import Dashboard from "./pages/Dashboard.vue";
import ProjectsPage from "./pages/ProjectsPage.vue";
import ProjectEditorPage from "./pages/ProjectEditorPage.vue";
import PartnersPage from "./pages/PartnersPage.vue";
import SectionsPage from "./pages/SectionsPage.vue";
import MediaPage from "./pages/MediaPage.vue";
import PublishPage from "./pages/PublishPage.vue";
import LogsPage from "./pages/LogsPage.vue";
import LoginPage from "./pages/LoginPage.vue";
import NotFoundPage from "./pages/NotFoundPage.vue";

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", component: Dashboard, meta: { title: "仪表盘" } },
    { path: "/projects", component: ProjectsPage, meta: { title: "案例管理" } },
    {
      path: "/projects/:id",
      component: ProjectEditorPage,
      meta: { title: "编辑案例" },
    },
    {
      path: "/partners",
      component: PartnersPage,
      meta: { title: "合作商管理" },
    },
    { path: "/sections", component: SectionsPage, meta: { title: "内容区块" } },
    { path: "/media", component: MediaPage, meta: { title: "媒体库" } },
    { path: "/publish", component: PublishPage, meta: { title: "发布与版本" } },
    { path: "/logs", component: LogsPage, meta: { title: "操作日志" } },
    { path: "/login", component: LoginPage, meta: { public: true } },
    {
      path: "/:pathMatch(.*)*",
      component: NotFoundPage,
      meta: { public: true },
    },
  ],
});
