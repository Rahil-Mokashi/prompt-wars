# Lighthouse (measured)

> This run was made before the redesign, the added languages and the service worker. It does not describe the
> current page. Run it again after the next deploy.

One run of Lighthouse 12.8.2 on 2026-10-23 against https://promptwars-rahil.web.app,
mobile form factor, default throttling, headless Chrome.

| Category       | Score |
| -------------- | ----- |
| Performance    | 94    |
| Accessibility  | 100   |
| Best Practices | 100   |
| SEO            | 100   |

| Metric                   | Value |
| ------------------------ | ----- |
| First Contentful Paint   | 2.5 s |
| Largest Contentful Paint | 2.5 s |
| Total Blocking Time      | 0 ms  |
| Cumulative Layout Shift  | 0     |
| Speed Index              | 2.5 s |

Production bundle (`npm run build`): JS 92.76 kB (30.60 kB gzip), CSS 2.88 kB (1.17 kB gzip).
