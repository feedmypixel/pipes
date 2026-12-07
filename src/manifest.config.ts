import { defineManifest } from '@crxjs/vite-plugin'
import { version } from '../package.json'
import { OPTIONS_PAGE } from './lib/config'

const isFirefox = process.env.TARGET === 'firefox'

export default defineManifest({
  manifest_version: 3,
  name: 'Pipes: GitHub Actions & GitLab CI status',
  version,
  description:
    'Watch GitHub Actions and GitLab CI/CD pipeline status across the repos you care about.',

  permissions: ['storage', 'alarms', 'notifications', ...(isFirefox ? [] : ['sidePanel'])],

  // SaaS hosts known at build time. Self-hosted GitLab / GitHub Enterprise
  // origins are requested at runtime via chrome.permissions.request() when an
  // account is added. See optional_host_permissions.
  host_permissions: ['https://api.github.com/*', 'https://gitlab.com/*'],
  optional_host_permissions: ['https://*/*'],

  background: isFirefox
    ? { scripts: ['src/background/service-worker.ts'], type: 'module' }
    : { service_worker: 'src/background/service-worker.ts', type: 'module' },

  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'Pipes',
    default_icon: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png'
    }
  },

  ...(isFirefox
    ? { sidebar_action: { default_panel: 'src/sidepanel/index.html', default_title: 'Pipes' } }
    : { side_panel: { default_path: 'src/sidepanel/index.html' } }),

  options_ui: {
    page: OPTIONS_PAGE,
    open_in_tab: true
  },

  icons: {
    16: 'icons/icon-16.png',
    32: 'icons/icon-32.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png'
  },

  ...(isFirefox
    ? {
        browser_specific_settings: {
          gecko: {
            id: 'pipes@feedmypixel.com',
            strict_min_version: '142.0',
            data_collection_permissions: { required: ['none'] }
          }
        }
      }
    : {}),

  // Status glyphs used as notification icons (not part of the manifest icon set). Declared so
  // crxjs packages them and the service worker can reference them by path.
  web_accessible_resources: [
    {
      resources: ['icons/status-success.png', 'icons/status-failed.png'],
      matches: ['<all_urls>']
    }
  ]
})
