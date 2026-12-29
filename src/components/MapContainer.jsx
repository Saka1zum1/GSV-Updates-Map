import { useEffect, useRef } from 'react';
import L from 'leaflet';
// leaflet.draw and some legacy plugins expect a global Leaflet namespace.
if (typeof window !== 'undefined') {
    window.L = L;
}
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet-contextmenu/dist/leaflet.contextmenu.css';
import '../styles/popup.css';

// Import required Leaflet plugins
import 'leaflet.markercluster';
import 'leaflet.heat';
import 'leaflet-contextmenu';

// Import the local leaflet-draw plugin
import '../../public/leaflet-draw/leaflet.draw.js';
import '../../public/leaflet-draw/leaflet.draw.css';

import {
    getIconType,
    colorOptions,
    copyCoords,
    openNearestPano
} from '../utils/constants.js';
import { createRoot } from 'react-dom/client';
import MarkerPopup from './MarkerPopup.jsx';
import { PanoramasLayer } from '../utils/PanoramasLayer.js';
import SearchResultMarker from './SearchResultMarker.jsx';
import { createWebGLMarkerLayer } from './WebGLMarkerLayer.jsx';

const MapContainer = ({
    data,
    filteredData,
    onDrawCreated,
    onDrawEdited,
    onDrawDeleted,
    isHeatmap,
    isCluster,
    colorPreference,
    gsvOpacity,
    searchResult,
    onSearchLocationUpdate,
    onSearchResultRemove
}) => {
    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markersRef = useRef([]);
    const clusterGroupRef = useRef(null);
    const heatmapLayerRef = useRef(null);
    const drawnItemsRef = useRef(null);
    const drawControlRef = useRef(null);
    const gsvLayersRef = useRef({});
    const webglLayerRef = useRef(null);
    const measureStateRef = useRef({
        isActive: false,
        points: [],
        polyline: null,
        markers: [],
        tooltip: null,
        distanceLabel: null,
        floaterEl: null,
        floatingLatLng: null,
        _repositionHandler: null
    });

    // Helper function to normalize coordinates for worldCopyJump
    const normalizeLatLngs = (latlngs) => {
        if (!Array.isArray(latlngs)) return latlngs;

        return latlngs.map(coordArray => {
            if (Array.isArray(coordArray) && coordArray.length > 0 && Array.isArray(coordArray[0])) {
                // Handle nested arrays (polygon with holes)
                return coordArray.map(coord => normalizeCoord(coord));
            } else {
                // Handle simple coordinate array
                return normalizeCoord(coordArray);
            }
        });
    };

    const normalizeCoord = (coord) => {
        if (coord && typeof coord.lng !== 'undefined') {
            // Normalize longitude to [-180, 180] range
            let lng = coord.lng;
            while (lng > 180) lng -= 360;
            while (lng < -180) lng += 360;

            return L.latLng(coord.lat, lng);
        }
        return coord;
    };

    // Initialize map (once only)
    useEffect(() => {
        if (!mapRef.current || mapInstanceRef.current) return;

        // Create base layers
        const roadmapBaseLayer = L.tileLayer("https://www.google.com/maps/vt?pb=!1m4!1m3!1i{z}!2i{x}!3i{y}!2m3!1e0!2sm!3i804570158!3m14!2sen!3scn!5e1105!12m5!1e68!2m2!1sset!2sRoadmap!4e2!12m4!1e26!2m2!1sstyles!2zcy5lOmx8cC52Om9mZixzLnQ6MXxzLmU6Z3xwLnY6b2ZmLHMudDoxN3xzLmU6Z3xwLnY6b2ZmLHMudDoxOHxzLmU6Z3xwLnY6b2Zm!4e0!5m1!1e0!23i1368782!23i1368785!23i4861626!23i10211310!23i1381938!23i47054629!23i47029525!23i72272233!23i72272234!23i72272236!23i94255677!23i72860224!23i100760045!23i10212434!23i100799651!23i72549439!23i100760094!23i100760229!23i100760290"
        );

        const roadmapLabelsLayer = L.tileLayer("https://www.google.com/maps/vt?pb=!1m5!1m4!1i{z}!2i{x}!3i{y}!4i256!2m1!2sm!3m17!2sen!3scn!5e18!12m4!1e68!2m2!1sset!2sRoadmap!12m3!1e37!2m1!1ssmartmaps!12m4!1e26!2m2!1sstyles!2ss.e:g|p.v:off,s.t:1|s.e:g.s|p.v:on,s.e:l|p.v:on!5m1!5f3",
            { pane: "labelPane" });

        const satelliteBaseLayer = L.tileLayer("https://www.google.com/maps/vt?pb=!1m7!8m6!1m3!1i{z}!2i{x}!3i{y}!2i9!3x1!2m2!1e1!2sm!3m3!2sen!3scn!5e1105!4e0!5m4!1e0!8m2!1e1!1e1!6m6!1e12!2i2!11e0!39b0!44e0!50e0"
        );

        const osmLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { subdomains: ["a", "b", "c"] });

        const terrainBaseLayer = L.tileLayer("https://www.google.com/maps/vt?pb=!1m4!1m3!1i{z}!2i{x}!3i{y}!2m3!1e0!2sm!3i804570158!2m2!1e5!2sshading!2m2!1e6!2scontours!3m14!2sen!3scn!5e1105!12m5!1e68!2m2!1sset!2sTerrain!4e2!12m4!1e26!2m2!1sstyles!2zcy5lOmx8cC52Om9mZixzLnQ6MXxzLmU6Z3xwLnY6b2ZmLHMudDoxN3xzLmU6Z3xwLnY6b2ZmLHMudDoxOHxzLmU6Z3xwLnY6b2Zm!4e0!5m1!1e0!23i1368782!23i1368785!23i4861626!23i10211310!23i1381938!23i47054629!23i47029525!23i72272233!23i72272234!23i72272236!23i94255677!23i72860224!23i100760045!23i10212434!23i100799651!23i72549439!23i100760094!23i100760229!23i100760290");

        const terrainLabelsLayer = roadmapLabelsLayer;

        const satelliteLabelsLayer = L.tileLayer("https://www.google.com/maps/vt?pb=!1m7!8m6!1m3!1i{z}!2i{x}!3i{y}!2i9!3x1!2m2!1e0!2sm!3m5!2sen!3smx!5e1105!12m1!1e4!4e0!5m5!1e0!8m2!1e1!1e1!8i47083502!6m6!1e12!2i2!11e0!39b0!44e0!50e0",
            { pane: "labelPane" });

        const roadmapLayer = L.layerGroup([roadmapBaseLayer, roadmapLabelsLayer]);

        const terrainLayer = L.layerGroup([terrainBaseLayer, terrainLabelsLayer]);

        const satelliteLayer = L.layerGroup([satelliteBaseLayer, satelliteLabelsLayer]);

        const cartoLightLayer = L.tileLayer("https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_4mxa_1_1e2b9bbf43f68c76f9cf607f", { subdomains: ["a", "b", "c"] });

        const cartoDarkLayer = L.tileLayer("https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=cb1_4mxa_1_1e2b9bbf43f68c76f9cf607f", { subdomains: ["a", "b", "c"] });

        // Create initial GSV layers (will be updated by color preference effect)
        const gsvLayer = L.tileLayer("", { pane: "coveragePane", opacity: gsvOpacity });
        const gsvLayer2 = L.tileLayer("", { pane: "coveragePane", opacity: gsvOpacity });
        const gsvLayer3 = L.tileLayer("", { pane: "coveragePane", opacity: gsvOpacity });

        // Create GSV Zoom Coverage layer
        const panoramasLayer = new PanoramasLayer({ pane: "panoramasPane" });

        // Store references to GSV layers for opacity and color control
        gsvLayersRef.current = {
            gsvLayer,
            gsvLayer2,
            gsvLayer3
        };

        // Initialize map
        const map = L.map(mapRef.current, {
            minZoom: 1,
            contextmenu: true,
            contextmenuItems: [
                { text: 'Copy Coordinates', callback: copyCoords },
                { text: 'See Nearest Pano', callback: openNearestPano },
                '-',
                {
                    text: 'Measure Distance',
                    callback: () => {
                        const state = measureStateRef.current;
                        if (!state.isActive) {
                            startMeasurement();
                        }
                    }
                },
                {
                    text: 'Clear Measurement',
                    callback: () => clearMeasurement()
                }
            ],
            center: [0, 0],
            zoom: 2,
            preferCanvas: true,
            zoomControl: false,
            worldCopyJump: true,
            attributionControl: false,
            zoomAnimation: true,
            maxZoom: 18
        });

        // Create panes
        map.createPane("labelPane");
        map.createPane("panoramasPane");
        map.createPane("coveragePane");
        map.createPane("measureLinePane");
        map.createPane("measurePointPane");
        // Make tooltip pane render above measure and other panes so labels aren't hidden
        if (map.getPane('tooltipPane')) map.getPane('tooltipPane').style.zIndex = 1000;
        map.getPane("labelPane").style.zIndex = 300;
        map.getPane("panoramasPane").style.zIndex = 500;
        map.getPane("coveragePane").style.zIndex = 200;
        map.getPane("measureLinePane").style.zIndex = 450;
        map.getPane("measurePointPane").style.zIndex = 700;

        // Add base layers
        const baseMaps = {
            "Roadmap": roadmapLayer,
            "Satellite": satelliteLayer,
            "Terrain": terrainLayer,
            "Carto Light": cartoLightLayer,
            "Carto Dark": cartoDarkLayer,
            "OSM": osmLayer,
        };

        const overlayMaps = {
            "Google street view": gsvLayersRef.current.gsvLayer,
            "Google street view official only": gsvLayersRef.current.gsvLayer2,
            "Google street view unofficial only": gsvLayersRef.current.gsvLayer3,
            "Show panoramas(Requires zoom 16+)": panoramasLayer
        };

        roadmapLayer.addTo(map);
        panoramasLayer.addTo(map);
        gsvLayersRef.current.gsvLayer.addTo(map);

        // Add layer control
        L.control.layers(baseMaps, overlayMaps, { position: "bottomleft" }).addTo(map);

        // Measurement helpers
        const formatDistance = (meters) => {
            return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
        };

        const updateTooltip = () => {
            const state = measureStateRef.current;
            if (state.points.length === 0) return;

            // Use an absolutely positioned floating label (DOM) so text size remains fixed regardless of zoom
            // Create floater if necessary
            if (!state.floaterEl) {
                const el = document.createElement('div');
                el.className = 'measure-floating-label';
                // position absolute so it's positioned relative to the map container
                el.style.position = 'absolute';
                el.style.zIndex = '2000';
                el.style.pointerEvents = 'none';
                el.style.display = 'none';
                // ensure map container is a positioned element so absolute children are relative to it
                if (!map.getContainer().style.position) map.getContainer().style.position = 'relative';
                map.getContainer().appendChild(el);
                state.floaterEl = el;

                // reposition handler bound to map movements
                state._repositionHandler = () => {
                    if (!state.floatingLatLng) return;
                    const p = map.latLngToContainerPoint(state.floatingLatLng);
                    state.floaterEl.style.left = `${p.x}px`;
                    state.floaterEl.style.top = `${p.y}px`;
                };
                map.on('move zoom viewreset', state._repositionHandler);
                // ensure initial placement in case point already set
                state._repositionHandler();
            }

            // show appropriate text
            if (state.points.length === 1) {
                const ll = state.points[0];
                if (ll && isFinite(ll.lat) && isFinite(ll.lng)) {
                    state.floaterEl.innerText = 'Click to set end point';
                    state.floatingLatLng = ll;
                    const p = map.latLngToContainerPoint(ll);
                    state.floaterEl.style.left = `${p.x}px`;
                    state.floaterEl.style.top = `${p.y}px`;
                    state.floaterEl.style.display = 'block';
                }
            } else if (state.points.length === 2) {
                const distance = state.points[0].distanceTo(state.points[1]);
                const midpoint = L.latLng(
                    (state.points[0].lat + state.points[1].lat) / 2,
                    (state.points[0].lng + state.points[1].lng) / 2
                );
                if (isFinite(midpoint.lat) && isFinite(midpoint.lng)) {
                    state.floaterEl.innerText = formatDistance(distance);
                    state.floatingLatLng = midpoint;
                    const p = map.latLngToContainerPoint(midpoint);
                    state.floaterEl.style.left = `${p.x}px`;
                    state.floaterEl.style.top = `${p.y}px`;
                    state.floaterEl.style.display = 'block';
                }
            }
        };

        const clearMeasurement = () => {
            const state = measureStateRef.current;

            if (state.polyline && map.hasLayer(state.polyline)) {
                map.removeLayer(state.polyline);
            }
            state.polyline = null;

            state.markers.forEach(pointData => {
                if (pointData && pointData.cleanup) {
                    pointData.cleanup();
                }
            });
            state.markers = [];

            // remove floating label and its map event listener
            if (state.floaterEl && state.floaterEl.parentNode) {
                try {
                    map.off('move zoom viewreset', state._repositionHandler);
                } catch (e) { }
                state.floaterEl.parentNode.removeChild(state.floaterEl);
            }
            state.floaterEl = null;
            state.floatingLatLng = null;
            state._repositionHandler = null;

            if (state.distanceLabel && map.hasLayer(state.distanceLabel)) {
                map.removeLayer(state.distanceLabel);
            }
            state.distanceLabel = null;

            if (state.tooltip && map.hasLayer(state.tooltip)) {
                map.removeLayer(state.tooltip);
            }
            state.tooltip = null;

            state.points = [];
            state.isActive = false;
            map.getContainer().style.cursor = '';
        };

        const startMeasurement = () => {
            clearMeasurement();
            const state = measureStateRef.current;
            state.isActive = true;
            map.getContainer().style.cursor = 'crosshair';
        };

        const addMeasurePoint = (latlng) => {
            const state = measureStateRef.current;
            if (!state.isActive) return;
            if (state.points.length >= 2) return;

            state.points.push(latlng);

            // Create a pure DOM element for the measurement point instead of Leaflet marker
            const pointEl = document.createElement('div');
            pointEl.className = 'measure-point-overlay';
            pointEl.style.cssText = `
                position: absolute;
                width: 18px;
                height: 18px;
                transform: translate(-50%, -50%);
                cursor: grab;
                z-index: 10000;
                pointer-events: auto;
            `;
            
            const innerCircle = document.createElement('div');
            innerCircle.style.cssText = `
                width: 14px;
                height: 14px;
                border: 3px solid #1a73e8;
                background: white;
                border-radius: 50%;
                box-sizing: border-box;
            `;
            pointEl.appendChild(innerCircle);
            
            // Position the element
            const updatePointPosition = (latLng) => {
                const point = map.latLngToContainerPoint(latLng);
                pointEl.style.left = `${point.x}px`;
                pointEl.style.top = `${point.y}px`;
            };
            
            updatePointPosition(latlng);
            map.getContainer().appendChild(pointEl);
            
            // Make it draggable
            let isDragging = false;
            let dragStartX, dragStartY;
            
            const onMouseDown = (e) => {
                isDragging = true;
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                pointEl.style.cursor = 'grabbing';
                e.stopPropagation();
                e.preventDefault();
            };
            
            const onMouseMove = (e) => {
                if (!isDragging) return;
                
                const containerPoint = map.latLngToContainerPoint(latlng);
                const deltaX = e.clientX - dragStartX;
                const deltaY = e.clientY - dragStartY;
                
                const newContainerPoint = L.point(containerPoint.x + deltaX, containerPoint.y + deltaY);
                const newLatLng = map.containerPointToLatLng(newContainerPoint);
                
                const idx = state.points.indexOf(latlng);
                if (idx !== -1) {
                    state.points[idx] = newLatLng;
                    latlng = newLatLng;
                }
                
                updatePointPosition(newLatLng);
                
                if (state.polyline) {
                    state.polyline.setLatLngs(state.points);
                }
                
                updateTooltip();
                
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                
                e.stopPropagation();
                e.preventDefault();
            };
            
            const onMouseUp = (e) => {
                if (isDragging) {
                    isDragging = false;
                    pointEl.style.cursor = 'grab';
                    e.stopPropagation();
                    e.preventDefault();
                }
            };
            
            pointEl.addEventListener('mousedown', onMouseDown);
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            
            // Update position on map movement
            const mapMoveHandler = () => {
                if (!isDragging) {
                    updatePointPosition(latlng);
                }
            };
            map.on('move', mapMoveHandler);
            map.on('zoom', mapMoveHandler);
            
            // Store references for cleanup
            const pointData = {
                element: pointEl,
                latLng: latlng,
                updatePosition: updatePointPosition,
                mapMoveHandler: mapMoveHandler,
                cleanup: () => {
                    pointEl.removeEventListener('mousedown', onMouseDown);
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                    map.off('move', mapMoveHandler);
                    map.off('zoom', mapMoveHandler);
                    if (pointEl.parentNode) {
                        pointEl.parentNode.removeChild(pointEl);
                    }
                }
            };
            
            state.markers.push(pointData);

            if (state.points.length === 2) {
                state.polyline = L.polyline(state.points, {
                    color: '#1a73e8',
                    weight: 3,
                    opacity: 0.85,
                    pane: 'measureLinePane',
                    interactive: false
                }).addTo(map);
                // disable pointer events on polyline path element
                try {
                    const pathEl = state.polyline.getElement && state.polyline.getElement();
                    if (pathEl) pathEl.style.pointerEvents = 'none';
                } catch (e) { }
            }

            updateTooltip();
        };

        // Add measurement click handler
        map.on('click', (e) => {
            if (measureStateRef.current.isActive && !e.originalEvent.defaultPrevented) {
                addMeasurePoint(e.latlng);
            }
        });

        // Initialize Leaflet Draw
        drawnItemsRef.current = new L.GeoJSON().addTo(map);

        const drawControl = new L.Control.Draw({
            position: 'bottomleft',
            draw: {
                polyline: false,
                marker: false,
                circlemarker: false,
                circle: false,
                polygon: {
                    allowIntersection: false,
                    drawError: {
                        color: '#e1e100',
                        message:
                            '<strong>Polygon draw does not allow intersections!<strong> (allowIntersection: false)',
                    },
                    shapeOptions: { color: '#5d8ce3' },
                },
                rectangle: { shapeOptions: { color: '#5d8ce3' } },
            },
            edit: { featureGroup: drawnItemsRef.current },
        })

        drawControlRef.current = drawControl;
        map.addControl(drawControl);

        // Draw event handlers
        map.on(L.Draw.Event.CREATED, function (e) {
            const layer = e.layer;

            // Fix coordinates for worldCopyJump compatibility
            if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
                const latlngs = layer.getLatLngs();
                const normalizedLatLngs = normalizeLatLngs(latlngs);
                layer.setLatLngs(normalizedLatLngs);
            }

            drawnItemsRef.current.addLayer(layer);
            if (onDrawCreated && onDrawCreated.current) {
                onDrawCreated.current(layer);
            }
        });

        map.on(L.Draw.Event.EDITED, function (e) {
            const layers = [];
            e.layers.eachLayer(function (layer) {
                // Fix coordinates for edited layers
                if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
                    const latlngs = layer.getLatLngs();
                    const normalizedLatLngs = normalizeLatLngs(latlngs);
                    layer.setLatLngs(normalizedLatLngs);
                }
                layers.push(layer);
            });
            if (onDrawEdited && onDrawEdited.current) {
                onDrawEdited.current(layers);
            }
        });

        map.on(L.Draw.Event.DELETED, function (e) {
            if (onDrawDeleted && onDrawDeleted.current) {
                onDrawDeleted.current();
            }
        });

        // Initialize cluster group
        clusterGroupRef.current = L.markerClusterGroup();

        mapInstanceRef.current = map;

        // Set initial GSV layer URLs with current color preference
        const colorKeys = Object.keys(colorOptions);
        const selectedColor = colorKeys[colorPreference];
        const [backgroundcolor, borderColor] = colorOptions[selectedColor];

        const gsvUrl = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e2*212b1*213e2*211m3*211e3*212b1*213e2*211m3*211e10*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m17%212sen%213sUS%215e18%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212ss.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A1.5%215m1%215f1.35`;
        const gsv2Url = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e2*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m17%212sen%213sUS%215e18%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212ss.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A1.5%215m1%215f1.35`
        const gsv3Url = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e3*212b1*213e2*211m3*211e10*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m17%212sen%213sUS%215e18%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212ss.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A1.5%215m1%215f1.35`

        gsvLayersRef.current.gsvLayer.setUrl(gsvUrl);
        gsvLayersRef.current.gsvLayer2.setUrl(gsv2Url);
        gsvLayersRef.current.gsvLayer3.setUrl(gsv3Url);

        // WebGL layer will be created automatically based on marker count in drawMarkers

        return () => {
            // Clean up draw control
            if (drawControlRef.current && mapInstanceRef.current) {
                mapInstanceRef.current.removeControl(drawControlRef.current);
                drawControlRef.current = null;
            }

            // Clean up drawn items
            if (drawnItemsRef.current && mapInstanceRef.current) {
                mapInstanceRef.current.removeLayer(drawnItemsRef.current);
                drawnItemsRef.current = null;
            }

            // Clean up WebGL layer
            if (webglLayerRef.current && mapInstanceRef.current) {
                mapInstanceRef.current.removeLayer(webglLayerRef.current);
                webglLayerRef.current = null;
            }

            // Clean up markers
            markersRef.current.forEach(marker => {
                if (marker.popupRoot) {
                    // 异步卸载避免渲染冲突
                    setTimeout(() => {
                        marker.popupRoot.unmount();
                    }, 0);
                }
            });
            // Clean up measurement
            clearMeasurement();
            markersRef.current = [];

            // Clean up map
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, []); // Remove colorPreference dependency

    // Separate useEffect for color scheme changes - updates GSV layer URLs without re-rendering map
    useEffect(() => {
        if (!gsvLayersRef.current) return;

        // Get selected colors
        const colorKeys = Object.keys(colorOptions);
        const selectedColor = colorKeys[colorPreference];
        const [backgroundcolor, borderColor] = colorOptions[selectedColor];

        // Generate new URLs with updated colors
        const gsvUrl = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e2*212b1*213e2*211m3*211e3*212b1*213e2*211m3*211e10*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m16%212sen%213sUS%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212sp.c%3A${encodeURIComponent(backgroundcolor)}%2Cs.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A3%215m1%215f1.5`;
        const gsv2Url = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e2*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m17%212sen%213sUS%215e18%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212ss.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A3%215m1%215f1.5`
        const gsv3Url = `https://maps.googleapis.com/maps/vt?pb=%211m5%211m4%211i{z}%212i{x}%213i{y}%214i256%212m8%211e2%212ssvv%214m2%211scc%212s*211m3*211e3*212b1*213e2*211m3*211e10*212b1*213e2*212b1*214b1%214m2%211ssvl%212s*212b1%213m17%212sen%213sUS%215e18%2112m4%211e68%212m2%211sset%212sRoadmap%2112m3%211e37%212m1%211ssmartmaps%2112m4%211e26%212m2%211sstyles%212sp.c%3A${encodeURIComponent(backgroundcolor)}%2Cs.e%3Ag.f%7Cp.c%3A${encodeURIComponent(backgroundcolor)}%7Cp.w%3A1%2Cs.e%3Ag.s%7Cp.c%3A${encodeURIComponent(borderColor)}%7Cp.w%3A3%215m1%215f1.5`

        // Update URLs for existing GSV layers
        const { gsvLayer, gsvLayer2, gsvLayer3 } = gsvLayersRef.current;

        if (gsvLayer && gsvLayer.setUrl) {
            gsvLayer.setUrl(gsvUrl);
        }
        if (gsvLayer2 && gsvLayer2.setUrl) {
            gsvLayer2.setUrl(gsv2Url);
        }
        if (gsvLayer3 && gsvLayer3.setUrl) {
            gsvLayer3.setUrl(gsv3Url);
        }
    }, [colorPreference]);

    // Separate useEffect for opacity control - prevents map re-rendering
    useEffect(() => {
        if (!gsvLayersRef.current) return;

        // Update opacity for all GSV layers without re-creating them
        Object.values(gsvLayersRef.current).forEach(layer => {
            if (layer && typeof layer.setOpacity === 'function') {
                layer.setOpacity(gsvOpacity);
            }
        });
    }, [gsvOpacity]);

    // Create marker icons
    const createIcon = (type) => {
        const iconUrls = {
            gen1: '/assets/markers/marker-green.png',
            gen2or3: '/assets/markers/marker-violet.png',
            gen4: '/assets/markers/marker-blue.png',
            newroad: '/assets/markers/marker-red.png',
            noblueline: '/assets/markers/marker-pink.png',
        };

        return L.icon({
            iconUrl: iconUrls[type] || iconUrls.gen4,
            iconAnchor: [12, 41]
        });
    };

    // Draw markers with intelligent rendering mode selection
    const drawMarkers = (mapData) => {
        if (!mapInstanceRef.current) return;

        // Determine rendering mode based on marker count and settings
        const markerCount = mapData ? mapData.length : 0;
        const shouldUseWebGL = markerCount > 100 && !isHeatmap && !isCluster;

        // Use WebGL rendering for large datasets
        if (shouldUseWebGL) {
            // Clean up traditional markers first
            if (clusterGroupRef.current && mapInstanceRef.current.hasLayer(clusterGroupRef.current)) {
                mapInstanceRef.current.removeLayer(clusterGroupRef.current);
                clusterGroupRef.current.clearLayers();
            }
            markersRef.current.forEach(marker => {
                if (marker.popupRoot) {
                    setTimeout(() => marker.popupRoot.unmount(), 0);
                }
                if (mapInstanceRef.current.hasLayer(marker)) {
                    mapInstanceRef.current.removeLayer(marker);
                }
            });
            markersRef.current = [];

            // Create or update WebGL layer
            if (!webglLayerRef.current) {
                webglLayerRef.current = createWebGLMarkerLayer({
                    data: mapData || []
                });
                webglLayerRef.current.addTo(mapInstanceRef.current);
            } else {
                webglLayerRef.current.setData(mapData);
            }
            return;
        }

        // Clean up WebGL layer if using traditional markers
        if (webglLayerRef.current && mapInstanceRef.current.hasLayer(webglLayerRef.current)) {
            mapInstanceRef.current.removeLayer(webglLayerRef.current);
            webglLayerRef.current = null;
        }

        // Clear existing markers and cluster group
        if (clusterGroupRef.current && mapInstanceRef.current.hasLayer(clusterGroupRef.current)) {
            mapInstanceRef.current.removeLayer(clusterGroupRef.current);
        }
        if (clusterGroupRef.current) {
            clusterGroupRef.current.clearLayers();
        }

        markersRef.current.forEach(marker => {
            // Clean up React roots asynchronously to avoid rendering conflicts
            if (marker.popupRoot) {
                setTimeout(() => {
                    marker.popupRoot.unmount();
                }, 0);
            }
            if (mapInstanceRef.current.hasLayer(marker)) {
                mapInstanceRef.current.removeLayer(marker);
            }
        });
        markersRef.current = [];

        // If no data, just clear and return
        if (!mapData || mapData.length === 0) return;

        // Performance optimization: batch marker creation
        const batchSize = 100;
        const totalBatches = Math.ceil(mapData.length / batchSize);
        let currentBatch = 0;

        const processBatch = () => {
            const start = currentBatch * batchSize;
            const end = Math.min(start + batchSize, mapData.length);

            for (let i = start; i < end; i++) {
                const item = mapData[i];
                if (!item.location) continue;

                const { location, panoId, types, source_link } = item;

                // Parse types for icon selection
                let typesList = [];
                if (typeof types === 'string') {
                    try {
                        typesList = JSON.parse(types);
                        if (!Array.isArray(typesList)) {
                            typesList = types.split(',').map(t => t.trim()).filter(Boolean);
                        }
                    } catch {
                        typesList = types.split(',').map(t => t.trim()).filter(Boolean);
                    }
                } else if (Array.isArray(types)) {
                    typesList = types;
                }

                const iconType = getIconType(typesList);
                const icon = createIcon(iconType);
                const marker = L.marker([location.y, location.x], { icon });

                // Create lazy popup - only render when first opened
                let popupRendered = false;
                let popupContainer = null;
                let popupRoot = null;

                const ensurePopupRendered = () => {
                    if (popupRendered) return popupContainer;

                    popupContainer = document.createElement('div');
                    popupContainer.style.visibility = 'hidden';

                    popupRoot = createRoot(popupContainer);
                    popupRoot.render(<MarkerPopup item={item} />);

                    popupRendered = true;

                    // Store root for cleanup
                    marker.popupRoot = popupRoot;

                    return popupContainer;
                };

                // Initially bind with empty popup
                marker.bindPopup('', {
                    direction: 'top',
                    offset: [0, -41],
                    className: 'custom-popup',
                    closeButton: false,
                });

                // Setup event handlers with lazy popup rendering and throttling
                let hoverTimeout = null;

                marker.on('mouseover', function () {
                    if (this.isPopupOpen()) return;

                    // Clear any pending hover timeout
                    if (hoverTimeout) clearTimeout(hoverTimeout);

                    // Add small delay to avoid rendering popup on quick mouse movements
                    hoverTimeout = setTimeout(() => {
                        // Render popup content on first hover
                        const container = ensurePopupRendered();
                        this.setPopupContent(container);
                        setTimeout(() => {
                            container.style.visibility = 'visible';
                            this.openPopup();
                        }, 0);
                    }, 150); // Reduced delay for better responsiveness
                });

                marker.on('mouseout', function () {
                    // Clear hover timeout to prevent popup rendering if mouse leaves quickly
                    if (hoverTimeout) {
                        clearTimeout(hoverTimeout);
                        hoverTimeout = null;
                    }
                    this.closePopup();
                });

                marker.on('click', function (e) {
                    // prevent triggering map click (which could add measure points)
                    L.DomEvent.stopPropagation(e);
                    const link = `https://www.google.com/maps/@?api=1&map_action=pano&pano=${panoId}`;
                    window.open(source_link ? source_link : link, '_blank');
                });

                try {
                    if (isCluster) {
                        // make sure marker has valid latlng before adding to cluster
                        const ll = marker.getLatLng && marker.getLatLng();
                        if (!ll || !isFinite(ll.lat) || !isFinite(ll.lng)) {
                            console.warn('[drawMarkers] skipping marker with invalid latlng', ll, item);
                        } else {
                            clusterGroupRef.current.addLayer(marker);
                        }
                    } else {
                        mapInstanceRef.current.addLayer(marker);
                    }
                } catch (err) {
                    console.error('[drawMarkers] error adding marker', err, item);
                }

                markersRef.current.push(marker);
            }

            currentBatch++;

            // Schedule next batch if there are more to process
            if (currentBatch < totalBatches) {
                // Use requestIdleCallback for better performance, fall back to setTimeout
                if (window.requestIdleCallback) {
                    window.requestIdleCallback(processBatch, { timeout: 16 });
                } else {
                    setTimeout(processBatch, 1);
                }
            } else {
                // All batches completed, add cluster group to map if clustering is enabled
                if (isCluster && clusterGroupRef.current && clusterGroupRef.current.getLayers().length > 0) {
                    mapInstanceRef.current.addLayer(clusterGroupRef.current);
                }
            }
        };

        // Start processing the first batch
        processBatch();
    };

    // Draw heatmap
    const drawHeatmap = (mapData) => {
        if (!mapInstanceRef.current) return;

        // Remove existing heatmap layer
        if (heatmapLayerRef.current && mapInstanceRef.current.hasLayer(heatmapLayerRef.current)) {
            mapInstanceRef.current.removeLayer(heatmapLayerRef.current);
            heatmapLayerRef.current = null;
        }

        // If no data, just return after clearing
        if (!mapData || mapData.length === 0) return;

        const heatData = mapData
            .filter(item => item.location) // Ensure location exists
            .map(item => [item.location.y, item.location.x, 100]);

        if (heatData.length > 0) {
            heatmapLayerRef.current = L.heatLayer(heatData, {
                radius: 20, // Increased from 25 for bigger heat spots
                blur: 25, // Increased from 15 for smoother blending
                minOpacity: 0.4, // Minimum opacity for better visibility
                max: 2.0, // Maximum intensity for color scaling
                maxZoom: 18,
                gradient: {
                    0.0: "blue",
                    0.2: "cyan",
                    0.4: "lime",
                    0.6: "yellow",
                    0.8: "orange",
                    1.0: "red",
                },
            }).addTo(mapInstanceRef.current);
        }
    };

    // Update map when data changes
    useEffect(() => {
        if (!mapInstanceRef.current || !data) return;

        // Only update layers, don't reinitialize the map
        if (isHeatmap) {
            // Clear any existing markers first
            if (clusterGroupRef.current) {
                mapInstanceRef.current.removeLayer(clusterGroupRef.current);
                clusterGroupRef.current.clearLayers();
            }
            markersRef.current.forEach(marker => {
                if (mapInstanceRef.current.hasLayer(marker)) {
                    mapInstanceRef.current.removeLayer(marker);
                }
            });
            markersRef.current = [];

            // Add heatmap
            drawHeatmap(data);
        } else {
            // Clear heatmap if exists
            if (heatmapLayerRef.current && mapInstanceRef.current.hasLayer(heatmapLayerRef.current)) {
                mapInstanceRef.current.removeLayer(heatmapLayerRef.current);
                heatmapLayerRef.current = null;
            }

            // Add markers
            drawMarkers(data);
        }
    }, [data, isHeatmap, isCluster]);

    return (
        <div
            ref={mapRef}
            className="w-full h-full"
            style={{ zIndex: 1 }}
        >
            {/* 搜索结果标记组件 */}
            {mapInstanceRef.current && searchResult && (
                <SearchResultMarker
                    map={mapInstanceRef.current}
                    searchResult={searchResult}
                    filteredData={filteredData}
                    onLocationUpdate={onSearchLocationUpdate}
                    onRemove={onSearchResultRemove}
                />
            )}
        </div>
    );
};

export default MapContainer;
