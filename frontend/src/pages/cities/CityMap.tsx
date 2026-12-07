import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, Popup, setWorkerUrl, type TransformStyleFunction } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Button } from '@/components/ui/button'
import type { City } from './cities'
import './CityMap.css'

setWorkerUrl(workerUrl)

const fillColors: Readonly<Record<string, string>> = {
  park: '#c5d7b3',
  water: '#a8ccdc',
  landcover_wood: '#b5cda8',
  landuse_residential: '#f0e4d3',
  building: '#e2cdbd',
}

const lineColors: Readonly<Record<string, string>> = {
  waterway: '#92bdcf',
  highway_minor: '#fffaf1',
  highway_major_casing: '#e2cbb0',
  highway_major_inner: '#fff4df',
  highway_motorway_casing: '#ddbd93',
  highway_motorway_inner: '#f7dfb4',
}

const colorCityMap: TransformStyleFunction = (_, style) => ({
  ...style,
  layers: style.layers.map(layer => {
    if (layer.id === 'background' && layer.type === 'background') {
      return { ...layer, paint: { ...layer.paint, 'background-color': '#f7f0e2' } }
    }
    if (layer.type === 'fill' && Object.hasOwn(fillColors, layer.id)) {
      return { ...layer, paint: { ...layer.paint, 'fill-color': fillColors[layer.id] } }
    }
    if (layer.type === 'line' && Object.hasOwn(lineColors, layer.id)) {
      return { ...layer, paint: { ...layer.paint, 'line-color': lineColors[layer.id] } }
    }
    return layer
  }),
})

type ScenarioPin = City['pins'][number] & {
  title: string
  level: string
  category?: string
  image: string
}

const minimumZoom = 9

export function CityMap({ city, pins, retry, onPreviewChange }: {
  city: City
  pins: ScenarioPin[]
  retry: () => void
  onPreviewChange: (scenarioId: string, open: boolean) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const navigate = useNavigate()

  useEffect(() => {
    if (!containerRef.current) return

    let map: MapLibreMap
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/positron',
        transformStyle: colorCityMap,
        center: new LngLatBounds(city.bounds).getCenter(),
        zoom: minimumZoom,
        maxBounds: city.bounds,
        minZoom: minimumZoom,
        maxZoom: 17,
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
        cooperativeGestures: true,
      })
    } catch {
      const failure = window.setTimeout(() => setStatus('failed'), 0)
      return () => window.clearTimeout(failure)
    }

    mapRef.current = map
    map.touchZoomRotate.disableRotation()
    map.addControl(new NavigationControl({ showCompass: false }))
    const timeout = window.setTimeout(() => setStatus('failed'), 15000)
    map.once('load', () => {
      window.clearTimeout(timeout)
      // MapLibre starts its compact attribution expanded. Use its own toggle once.
      map.getContainer()
        .querySelector<HTMLElement>('details.maplibregl-ctrl-attrib[open] > summary')
        ?.click()
      setStatus('ready')
    })
    map.on('webglcontextlost', () => setStatus('failed'))
    map.on('webglcontextrestored', () => setStatus('ready'))

    return () => {
      window.clearTimeout(timeout)
      map.remove()
      mapRef.current = null
    }
  }, [city])

  useEffect(() => {
    const map = mapRef.current
    if (!map || status !== 'ready') return

    const markers = pins.map(pin => {
      const image = document.createElement('img')
      image.alt = ''
      image.loading = 'lazy'
      image.className = 'absolute inset-0 size-full object-cover'
      image.addEventListener('error', () => image.remove(), { once: true })
      image.src = pin.image

      const content = document.createElement('div')
      content.className = 'city-scenario-caption relative grid gap-0.5 px-3.5 pt-9 pb-3.5'

      const title = document.createElement('h2')
      title.className = 'text-lg leading-tight'
      title.textContent = pin.title

      const metadata = document.createElement('p')
      metadata.className = 'text-xs font-semibold'
      const level = pin.level.charAt(0).toUpperCase() + pin.level.slice(1)
      metadata.textContent = [level, pin.category].filter(Boolean).join(' · ')

      const link = document.createElement('a')
      const href = `/scenarios/${pin.scenarioId}`
      link.href = href
      link.className = 'city-scenario-cover relative grid min-h-36 content-end text-white'
      link.setAttribute('aria-label', `View scenario: ${pin.title}`)
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        void navigate(href)
      })
      content.append(title, metadata)
      link.append(image, content)

      const popup = new Popup({ className: 'city-scenario-popup', maxWidth: 'min(260px, calc(100vw - 64px))' })
        .setDOMContent(link)
      popup.on('open', () => onPreviewChange(pin.scenarioId, true))
      popup.on('close', () => onPreviewChange(pin.scenarioId, false))

      const marker = new Marker({ color: city.accent })
        .setLngLat(pin.coordinates)
        .setPopup(popup)
        .addTo(map)
      const element = marker.getElement()
      element.classList.add('city-scenario-pin')
      element.setAttribute('aria-label', pin.title)
      element.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        if (!event.repeat) marker.togglePopup()
      })
      return marker
    })

    return () => markers.forEach(marker => marker.remove())
  }, [city, navigate, onPreviewChange, pins, status])

  return <section className="dash-panel grid min-w-0 gap-3" aria-label={`Map of ${city.name}`}>
    {status === 'loading' && <p role="status">Loading map…</p>}
    {status === 'failed' && <div className="flex flex-wrap items-center gap-3" role="status">
      <p>Couldn’t load the map. You can still browse the itinerary.</p>
      <Button variant="outline" onClick={retry}>Retry map</Button>
    </div>}
    <div ref={containerRef} hidden={status === 'failed'} aria-label={`${city.name} scenario map`}
      className="h-[clamp(280px,52vh,520px)] w-full overflow-hidden rounded-2xl" />
    {status === 'ready' && <Button variant="outline" className="w-fit" onClick={() => {
      const map = mapRef.current
      map?.jumpTo({ center: new LngLatBounds(city.bounds).getCenter(), zoom: minimumZoom })
    }}>Reset map view</Button>}
  </section>
}
