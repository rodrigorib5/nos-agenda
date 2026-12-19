/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

interface Aviso {
  title: string
  body?: string
  tag?: string
  dia?: string
}

self.addEventListener('push', (e) => {
  let a: Aviso = { title: 'Nós' }
  try {
    a = e.data?.json() as Aviso
  } catch {
    a = { title: e.data?.text() ?? 'Nós' }
  }
  e.waitUntil(
    self.registration.showNotification(a.title, {
      body: a.body,
      tag: a.tag,
      icon: 'icons/icon-192.png',
      badge: 'icons/badge-96.png',
      data: { dia: a.dia },
      lang: 'pt-BR',
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const dia = (e.notification.data as { dia?: string } | undefined)?.dia
  const url = new URL(self.registration.scope)
  if (dia) url.searchParams.set('dia', dia)
  e.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const aberta = janelas.find((j) => j.url.startsWith(self.registration.scope))
      if (aberta) {
        await aberta.focus()
        if (dia) await aberta.navigate(url.href)
        return
      }
      await self.clients.openWindow(url.href)
    })(),
  )
})
