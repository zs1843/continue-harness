# 构建与部署

文档站使用 VitePress，源码位于 `site/continue-harness-docs/docs/`。以下命令都在 `site/continue-harness-docs` 目录下执行。

## 安装依赖

```bash
cd site/continue-harness-docs
pnpm install --ignore-workspace --frozen-lockfile
```

## 本地预览

```bash
pnpm docs:dev
```

## 构建静态资源

```bash
pnpm docs:build
```

输出目录：

```text
site/continue-harness-docs/docs/.vitepress/dist/
```

## 预览构建产物

```bash
pnpm docs:preview
```

## 打包

```bash
tar -czf continue-harness-docs.tar.gz -C docs/.vitepress/dist .
```

## 部署

把 dist 目录内容上传到静态托管服务，例如：

- Nginx 静态目录
- GitHub Pages
- OSS/CDN
- Vercel
- Netlify
- 对象存储静态网站

部署在子路径时，在 `docs/.vitepress/config.mjs` 中配置 VitePress `base`。

仓库 CI 配置执行 Site 构建，没有站点部署步骤。上述托管服务是可选部署目标，不表示本仓库已部署到这些服务。
