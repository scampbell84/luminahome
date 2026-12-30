import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { WeatherRadarData, WeatherWindFieldData } from '../../types/config';
import {
  CloudRain,
  Wind,
  Play,
  Pause,
  Plus,
  Minus,
  Crosshair,
  Maximize2,
  X,
  Loader2,
} from 'lucide-react';

export type WeatherMapLayer = 'precipitation' | 'wind';

interface WeatherInteractiveMapProps {
  latitude: number;
  longitude: number;
  cityName: string;
  units: 'metric' | 'imperial';
  activeLayer: WeatherMapLayer;
  onChangeLayer: (layer: WeatherMapLayer) => void;
  format24?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  isVisible?: boolean;
}

interface WindParticle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

function interpolateWindVector(
  field: WeatherWindFieldData,
  lat: number,
  lon: number
): { u: number; v: number; speed: number } {
  const { minLat, maxLat, minLon, maxLon, rows, cols, points } = field;
  if (!points.length || rows < 2 || cols < 2) {
    return { u: 6, v: 2, speed: 6.3 };
  }

  const clampedLat = Math.max(minLat, Math.min(maxLat, lat));
  const clampedLon = Math.max(minLon, Math.min(maxLon, lon));

  const rFloat = ((clampedLat - minLat) / (maxLat - minLat)) * (rows - 1);
  const cFloat = ((clampedLon - minLon) / (maxLon - minLon)) * (cols - 1);

  const r0 = Math.max(0, Math.min(rows - 2, Math.floor(rFloat)));
  const c0 = Math.max(0, Math.min(cols - 2, Math.floor(cFloat)));
  const r1 = r0 + 1;
  const c1 = c0 + 1;

  const dr = rFloat - r0;
  const dc = cFloat - c0;

  const p00 = points[r0 * cols + c0];
  const p01 = points[r0 * cols + c1];
  const p10 = points[r1 * cols + c0];
  const p11 = points[r1 * cols + c1];

  if (!p00 || !p01 || !p10 || !p11) {
    return { u: p00?.u ?? 5, v: p00?.v ?? 2, speed: p00?.speed ?? 5.4 };
  }

  const u =
    (1 - dr) * ((1 - dc) * p00.u + dc * p01.u) +
    dr * ((1 - dc) * p10.u + dc * p11.u);
  const v =
    (1 - dr) * ((1 - dc) * p00.v + dc * p01.v) +
    dr * ((1 - dc) * p10.v + dc * p11.v);
  const speed = Math.sqrt(u * u + v * v);

  return { u, v, speed };
}

function getWindStrokeColor(speed: number, isImperial: boolean): string {
  const kmh = isImperial ? speed * 1.60934 : speed;
  if (kmh < 12) return 'rgba(125, 211, 252, 0.72)'; // Calm sky
  if (kmh < 25) return 'rgba(52, 211, 153, 0.78)';  // Breezy emerald
  if (kmh < 42) return 'rgba(251, 191, 36, 0.84)';  // Fresh amber
  return 'rgba(251, 113, 133, 0.88)';                // Strong rose
}

export const WeatherInteractiveMap: React.FC<WeatherInteractiveMapProps> = ({
  latitude,
  longitude,
  cityName,
  units,
  activeLayer,
  onChangeLayer,
  format24 = false,
  isExpanded = false,
  onToggleExpand,
  isVisible = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const homeMarkerRef = useRef<L.CircleMarker | null>(null);
  const radarLayersRef = useRef<Map<string, L.TileLayer>>(new Map());
  const activeRadarPathRef = useRef<string | null>(null);

  const [radarData, setRadarData] = useState<WeatherRadarData | null>(null);
  const [windField, setWindField] = useState<WeatherWindFieldData | null>(null);
  const [radarFrameIdx, setRadarFrameIdx] = useState<number>(0);
  const [isPlayingRadar, setIsPlayingRadar] = useState<boolean>(true);
  const [loadingLayer, setLoadingLayer] = useState<boolean>(true);

  const isImperial = units === 'imperial';

  // Fetch radar frames and regional wind field
  useEffect(() => {
    let cancelled = false;
    setLoadingLayer(true);

    const loadMapLayers = async () => {
      try {
        const [radarRes, windRes] = await Promise.allSettled([
          fetch('/api/weather/radar', { headers: { Accept: 'application/json' } }),
          fetch(
            `/api/weather/wind-field?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&units=${encodeURIComponent(units)}`,
            { headers: { Accept: 'application/json' } }
          ),
        ]);

        if (cancelled) return;

        if (radarRes.status === 'fulfilled' && radarRes.value.ok) {
          const rData: WeatherRadarData = await radarRes.value.json();
          setRadarData(rData);
          if (rData.frames.length > 0) {
            const lastPastIdx = rData.frames.reduce(
              (acc, frame, idx) => (!frame.isNowcast ? idx : acc),
              0
            );
            setRadarFrameIdx(lastPastIdx);
          }
        }

        if (windRes.status === 'fulfilled' && windRes.value.ok) {
          const wData: WeatherWindFieldData = await windRes.value.json();
          setWindField(wData);
        }
      } catch {
        // Handled gracefully with empty states
      } finally {
        if (!cancelled) setLoadingLayer(false);
      }
    };

    loadMapLayers();
    const refreshId = window.setInterval(loadMapLayers, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(refreshId);
    };
  }, [latitude, longitude, units]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: isExpanded ? 7 : 6,
      minZoom: 4,
      maxZoom: 11,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
    });

    // Keyless native dark-mode basemap (Esri World Dark Gray Canvas)
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        zIndex: 1,
        attribution: 'Tiles &copy; Esri',
      }
    ).addTo(map);

    // Transparent city & border labels rendered above precipitation radar for crisp legibility
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        zIndex: 40,
        opacity: 0.85,
      }
    ).addTo(map);

    const marker = L.circleMarker([latitude, longitude], {
      radius: 7,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#38bdf8',
      fillOpacity: 1,
    })
      .bindTooltip(cityName, {
        direction: 'top',
        offset: [0, -8],
      })
      .addTo(map);

    mapRef.current = map;
    homeMarkerRef.current = marker;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      radarLayersRef.current.clear();
      activeRadarPathRef.current = null;
      map.remove();
      mapRef.current = null;
      homeMarkerRef.current = null;
    };
  }, []);

  // Re-center map when home coordinates change
  useEffect(() => {
    const map = mapRef.current;
    const marker = homeMarkerRef.current;
    if (!map || !marker) return;
    map.setView([latitude, longitude], isExpanded ? 7 : 6, { animate: false });
    marker.setLatLng([latitude, longitude]);
    marker.setTooltipContent(cityName);
  }, [latitude, longitude, cityName, isExpanded]);

  // Invalidate Leaflet layout whenever visibility or expanded mode changes
  useEffect(() => {
    if (!isVisible || !mapRef.current) return;
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize({ animate: false });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [isVisible, isExpanded]);

  // Manage RainViewer radar tile layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Hide all radar layers if Wind layer is active or no radar frames
    if (activeLayer !== 'precipitation' || !radarData || radarData.frames.length === 0) {
      radarLayersRef.current.forEach((layer) => {
        if (map.hasLayer(layer)) layer.setOpacity(0);
      });
      activeRadarPathRef.current = null;
      return;
    }

    const safeIdx = Math.max(0, Math.min(radarData.frames.length - 1, radarFrameIdx));
    const frame = radarData.frames[safeIdx];
    if (!frame) return;

    const frameKey = `${radarData.host}${frame.path}`;
    let layer = radarLayersRef.current.get(frameKey);
    if (!layer) {
      const tileUrl = `${radarData.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
      layer = L.tileLayer(tileUrl, {
        tileSize: 256,
        opacity: 0,
        maxNativeZoom: 7,
        maxZoom: 12,
        zIndex: 25,
        attribution: 'Radar &copy; RainViewer',
      });
      layer.addTo(map);
      radarLayersRef.current.set(frameKey, layer);
    }

    // Fade previous frame out, current frame in
    radarLayersRef.current.forEach((existingLayer, key) => {
      if (key === frameKey) {
        existingLayer.setOpacity(0.72);
      } else {
        existingLayer.setOpacity(0);
      }
    });
    activeRadarPathRef.current = frameKey;
  }, [activeLayer, radarData, radarFrameIdx]);

  // Radar playback animation interval
  useEffect(() => {
    if (
      !isVisible ||
      activeLayer !== 'precipitation' ||
      !isPlayingRadar ||
      !radarData ||
      radarData.frames.length <= 1
    ) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const interval = window.setInterval(() => {
      setRadarFrameIdx((prev) => (prev + 1) % radarData.frames.length);
    }, 850);

    return () => window.clearInterval(interval);
  }, [isVisible, activeLayer, isPlayingRadar, radarData]);

  // Animated Canvas 2D Wind Streamlines overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    const map = mapRef.current;
    if (!canvas || !map) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!isVisible || activeLayer !== 'wind' || !windField) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    const particleCount = isExpanded ? 190 : 120;
    const particles: WindParticle[] = [];

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
    };

    const spawnParticle = (p?: WindParticle): WindParticle => {
      const target = p || { x: 0, y: 0, age: 0, maxAge: 60 };
      target.x = Math.random() * width;
      target.y = Math.random() * height;
      target.age = 0;
      target.maxAge = 45 + Math.floor(Math.random() * 55);
      return target;
    };

    resizeCanvas();
    for (let i = 0; i < particleCount; i++) {
      const p = spawnParticle();
      p.age = Math.floor(Math.random() * p.maxAge);
      particles.push(p);
    }

    const drawStaticVectors = () => {
      ctx.clearRect(0, 0, width, height);
      windField.points.forEach((pt) => {
        const px = map.latLngToContainerPoint([pt.lat, pt.lon]);
        if (px.x < 10 || px.x > width - 10 || px.y < 10 || px.y > height - 10) return;
        const len = Math.max(14, Math.min(34, pt.speed * 0.9));
        const angle = Math.atan2(-pt.v, pt.u);
        const endX = px.x + Math.cos(angle) * len;
        const endY = px.y + Math.sin(angle) * len;

        ctx.strokeStyle = getWindStrokeColor(pt.speed, isImperial);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px.x, px.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Arrowhead
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - Math.cos(angle - 0.5) * 6, endY - Math.sin(angle - 0.5) * 6);
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - Math.cos(angle + 0.5) * 6, endY - Math.sin(angle + 0.5) * 6);
        ctx.stroke();
      });
    };

    const handleMapMove = () => {
      ctx.clearRect(0, 0, width, height);
      if (prefersReduced) {
        drawStaticVectors();
      } else {
        for (let i = 0; i < particles.length; i++) {
          spawnParticle(particles[i]);
        }
      }
    };

    map.on('move', handleMapMove);
    map.on('zoom', handleMapMove);
    map.on('resize', resizeCanvas);

    if (prefersReduced) {
      drawStaticVectors();
    } else {
      const step = () => {
        // Gentle trail fade using destination-in alpha decay
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.91)';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';

        ctx.lineWidth = isExpanded ? 1.85 : 1.6;
        ctx.lineCap = 'round';

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.age >= p.maxAge || p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) {
            spawnParticle(p);
            continue;
          }

          const latLng = map.containerPointToLatLng([p.x, p.y]);
          const vec = interpolateWindVector(windField, latLng.lat, latLng.lng);
          const speedScale = isImperial ? 0.19 : 0.12;
          const dx = vec.u * speedScale;
          const dy = -vec.v * speedScale; // Screen Y is inverted vs northward V

          const nextX = p.x + dx;
          const nextY = p.y + dy;

          ctx.strokeStyle = getWindStrokeColor(vec.speed, isImperial);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(nextX, nextY);
          ctx.stroke();

          p.x = nextX;
          p.y = nextY;
          p.age += 1;
        }

        animId = window.requestAnimationFrame(step);
      };

      animId = window.requestAnimationFrame(step);
    }

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      map.off('move', handleMapMove);
      map.off('zoom', handleMapMove);
      map.off('resize', resizeCanvas);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [isVisible, activeLayer, windField, isImperial, isExpanded]);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut();
  }, []);

  const handleRecenter = useCallback(() => {
    mapRef.current?.setView([latitude, longitude], isExpanded ? 7 : 6, { animate: true });
  }, [latitude, longitude, isExpanded]);

  const currentRadarFrame =
    radarData && radarData.frames.length > 0
      ? radarData.frames[Math.max(0, Math.min(radarData.frames.length - 1, radarFrameIdx))]
      : null;

  const formattedRadarTime = currentRadarFrame
    ? new Date(currentRadarFrame.time * 1000).toLocaleTimeString(undefined, {
        hour: format24 ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: !format24,
      })
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden rounded-[inherit] bg-[#0b1322] select-none">
      {/* Leaflet Interactive Map Canvas */}
      <div
        ref={mapContainerRef}
        className="lumina-weather-map w-full h-full"
        aria-label={`${activeLayer === 'precipitation' ? 'Precipitation radar' : 'Wind flow'} map for ${cityName}`}
      />

      {/* Animated Wind Streamlines Overlay Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-[410]"
        aria-hidden="true"
      />

      {/* Top Overlay Toolbar: Layer Switcher + Map Actions */}
      <div className="absolute top-3 left-3 right-3 z-[450] flex items-center justify-between gap-2 pointer-events-none">
        {/* Segmented Layer Control */}
        <div
          className="pointer-events-auto hig-liquid-glass rounded-full p-1 flex items-center gap-1"
          role="tablist"
          aria-label="Weather Map Layer"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === 'precipitation'}
            onClick={() => onChangeLayer('precipitation')}
            className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeLayer === 'precipitation'
                ? 'bg-sky-400/25 text-white border border-sky-300/35'
                : 'text-white/70 hover:text-white border border-transparent'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5 text-sky-300" />
            <span>Precipitation</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === 'wind'}
            onClick={() => onChangeLayer('wind')}
            className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeLayer === 'wind'
                ? 'bg-sky-400/25 text-white border border-sky-300/35'
                : 'text-white/70 hover:text-white border border-transparent'
            }`}
          >
            <Wind className="w-3.5 h-3.5 text-sky-300" />
            <span>Wind</span>
          </button>
        </div>

        {/* Right Controls: Zoom / Recenter / Expand or Close */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="hig-liquid-glass rounded-full p-1 flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out map"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Recenter on home location"
              title="Recenter on Home"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={isExpanded ? 'Close full-screen map' : 'Expand map full screen'}
              className="hig-liquid-glass w-11 h-11 rounded-full flex items-center justify-center text-white/85 hover:text-white transition-colors cursor-pointer"
            >
              {isExpanded ? <X className="w-5 h-5" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Loading Indicator */}
      {loadingLayer && (
        <div className="absolute inset-0 z-[440] pointer-events-none flex items-center justify-center">
          <div className="hig-liquid-glass px-4 py-2 rounded-full flex items-center gap-2 text-[12.5px] text-white/85">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
            <span>Loading weather layer…</span>
          </div>
        </div>
      )}

      {/* Bottom Controls: Radar Playback Scrubber OR Wind Speed Legend */}
      <div className="absolute bottom-3 left-3 right-3 z-[450] flex flex-wrap items-end justify-between gap-2 pointer-events-none">
        {activeLayer === 'precipitation' ? (
          <>
            {radarData && radarData.frames.length > 0 ? (
              <div className="pointer-events-auto hig-liquid-glass rounded-full px-3 py-1.5 flex items-center gap-2.5 max-w-full">
                <button
                  type="button"
                  onClick={() => setIsPlayingRadar((p) => !p)}
                  aria-label={isPlayingRadar ? 'Pause radar animation' : 'Play radar animation'}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/18 flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer"
                >
                  {isPlayingRadar ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, radarData.frames.length - 1)}
                  value={radarFrameIdx}
                  onChange={(e) => {
                    setIsPlayingRadar(false);
                    setRadarFrameIdx(parseInt(e.target.value, 10));
                  }}
                  aria-label="Radar time scrubber"
                  className="w-24 sm:w-36 accent-sky-400 cursor-pointer h-1.5"
                />
                <div className="text-[12px] text-white/90 hig-tabular whitespace-nowrap pr-1">
                  <span>{formattedRadarTime}</span>
                  {currentRadarFrame?.isNowcast && (
                    <span className="text-sky-300 ml-1.5">Forecast</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="pointer-events-auto hig-liquid-glass rounded-full px-3.5 py-2 text-[12px] text-white/70">
                Live radar frames unavailable right now
              </div>
            )}

            {/* Precipitation Intensity Legend */}
            <div className="pointer-events-auto hig-liquid-glass rounded-full px-3.5 py-2 flex items-center gap-2.5 text-[11px] text-white/75">
              <span>Light</span>
              <div
                className="w-20 h-2 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #38bdf8 0%, #22c55e 35%, #facc15 65%, #f97316 85%, #ef4444 100%)',
                }}
              />
              <span>Heavy</span>
            </div>
          </>
        ) : (
          <>
            <div className="pointer-events-auto hig-liquid-glass rounded-full px-3.5 py-2 text-[12px] text-white/85 hig-tabular">
              Live Regional Wind Flow
              {windField && (
                <span className="text-white/55"> · {windField.unit}</span>
              )}
            </div>

            {/* Wind Velocity Legend */}
            <div className="pointer-events-auto hig-liquid-glass rounded-full px-3.5 py-2 flex items-center gap-2.5 text-[11px] text-white/75">
              <span>Calm</span>
              <div
                className="w-20 h-2 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #7dd3fc 0%, #34d399 38%, #fbbf24 72%, #fb7185 100%)',
                }}
              />
              <span>Strong</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
