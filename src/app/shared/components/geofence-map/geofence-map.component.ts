import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import * as L from 'leaflet';
import '@/shared/leaflet-global';
import 'leaflet-draw';
import 'leaflet.path.drag';
import 'leaflet-draw-drag';

@Component({
  selector: 'app-geofence-map',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './geofence-map.component.html',
  styleUrl: './geofence-map.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class GeofenceMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;

  @Input() initialPolygon: any = null;
  @Input() viewOnly: boolean = false;
  @Input() centerLat: number | string | null = null;
  @Input() centerLng: number | string | null = null;
  @Input() allowedShapes: string[] = ['polygon', 'rectangle', 'circle', 'triangle'];

  @Output() polygonChange = new EventEmitter<any>();
  @Output() clear = new EventEmitter<void>();

  private map?: L.Map;
  private drawControl?: L.Control.Draw;
  private drawnItems: L.FeatureGroup = new L.FeatureGroup();
  private centerMarkers: L.FeatureGroup = new L.FeatureGroup();
  private isInitialized = false;
  private resizeObserver?: ResizeObserver;

  private renderCenterDot(layer: any): void {
    if (layer instanceof L.Circle) {
      const dot = L.circleMarker(layer.getLatLng(), { radius: 4, color: '#3388ff', fillColor: '#3388ff', fillOpacity: 1, weight: 1, interactive: false });
      this.centerMarkers.addLayer(dot);

      layer.on('drag', () => {
        dot.setLatLng(layer.getLatLng());
      });
      
      layer.on('edit', () => {
        dot.setLatLng(layer.getLatLng());
      });
    }
  }

  ngAfterViewInit(): void {
    this.initMap();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialPolygon'] && this.isInitialized) {
      this.loadInitialPolygon();
    }
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.map) {
      this.map.remove();
    }
  }

  drawTriangle(): void {
    if (!this.map || !this.drawControl) return;
    
    try {
      // Access the internal polygon handler from the draw control
      const drawToolbar = (Object.values((this.drawControl as any)._toolbars)[0] as any);
      const polygonTool = drawToolbar._modes.polygon.handler;
      
      polygonTool.enable();

      // Override addVertex to auto-finish after 3 points
      const originalAddVertex = polygonTool.addVertex;
      polygonTool.addVertex = function(latlng: any) {
        originalAddVertex.call(this, latlng);
        if (this._markers && this._markers.length === 3) {
          this._finishShape();
          // Restore original function for normal polygons
          polygonTool.addVertex = originalAddVertex;
        }
      };
    } catch (err) {
      console.error('Failed to trigger triangle tool', err);
    }
  }

  private initMap(): void {
    if (!this.mapContainer?.nativeElement || this.map) return;

    let initialCenter: [number, number] = [20.5937, 78.9629];
    let initialZoom = 5;

    if (this.centerLat && this.centerLng) {
      initialCenter = [Number(this.centerLat), Number(this.centerLng)];
      initialZoom = 14;
    }

    this.map = L.map(this.mapContainer.nativeElement, {
      center: initialCenter,
      zoom: initialZoom,
      scrollWheelZoom: true,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19
    }).addTo(this.map);

    this.map.addLayer(this.drawnItems);
    this.map.addLayer(this.centerMarkers);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    });
    this.resizeObserver.observe(this.mapContainer.nativeElement);

    if (!this.viewOnly) {
      this.drawControl = new L.Control.Draw({
        edit: {
          featureGroup: this.drawnItems,
          remove: true
        },
        draw: {
          polygon: this.allowedShapes.includes('polygon') ? { allowIntersection: true, showArea: true } : false,
          polyline: this.allowedShapes.includes('polyline') ? {} : false,
          circle: this.allowedShapes.includes('circle') ? {} : false,
          rectangle: this.allowedShapes.includes('rectangle') ? {} : false,
          marker: this.allowedShapes.includes('marker') ? {} : false,
          circlemarker: this.allowedShapes.includes('circlemarker') ? {} : false
        }
      });
      this.map.addControl(this.drawControl);

      this.map.on('draw:created', (e: any) => {
        // Clear existing to only allow one polygon at a time
        this.drawnItems.clearLayers();
        this.centerMarkers.clearLayers();
        const layer = e.layer;
        this.drawnItems.addLayer(layer);
        this.renderCenterDot(layer);
      });

      this.map.on('draw:edited', (e: any) => {
        this.centerMarkers.clearLayers();
        this.drawnItems.eachLayer((layer: any) => {
           this.renderCenterDot(layer);
        });
      });

      this.map.on('draw:deleted', (e: any) => {
        this.centerMarkers.clearLayers();
        this.drawnItems.eachLayer((layer: any) => {
           this.renderCenterDot(layer);
        });
      });

      // Inject the Triangle button into the main Leaflet Draw toolbar
      setTimeout(() => {
        if (this.allowedShapes.includes('triangle') && this.mapContainer) {
          const toolbar = this.mapContainer.nativeElement.querySelector('.leaflet-draw-toolbar-top');
          if (toolbar) {
            const a = document.createElement('a');
            a.href = 'javascript:void(0)';
            a.title = 'Draw a triangle';
            a.className = 'leaflet-draw-draw-polygon'; // Reuse polygon styling
            a.style.backgroundImage = 'none';
            a.innerHTML = '<span style="display:flex; align-items:center; justify-content:center; height:100%; font-size:12px; color:#464646;">▲</span>';
            a.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              this.drawTriangle();
            };
            toolbar.appendChild(a);
          }
        }
      }, 500);
    }

    this.isInitialized = true;
    this.loadInitialPolygon();
    
    // Fix map rendering issues in modal
    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 200);
  }

  private loadInitialPolygon(): void {
    if (!this.map) return;
    
    this.drawnItems.clearLayers();
    this.centerMarkers.clearLayers();
    
    if (this.initialPolygon) {
      try {
        let geoJsonData = this.initialPolygon;
      if (typeof this.initialPolygon === 'string') {
        geoJsonData = JSON.parse(this.initialPolygon);
      }

      // Handle circle loading (GeoJSON exports circles as Point with a radius property)
      const geoJsonLayer = L.geoJSON(geoJsonData, {
        pointToLayer: (feature, latlng) => {
          if (feature.properties && feature.properties.radius) {
            return L.circle(latlng, { radius: feature.properties.radius });
          }
          return L.marker(latlng);
        }
      });
        geoJsonLayer.eachLayer((layer: any) => {
          this.drawnItems.addLayer(layer);
          this.renderCenterDot(layer);
        });

        if (this.drawnItems.getBounds().isValid()) {
          // Delay fitBounds to ensure map has its correct dimensions after dialog animation
          setTimeout(() => {
            if (this.map) {
              this.map.fitBounds(this.drawnItems.getBounds());
            }
          }, 300);
        }
      } catch (err) {
        console.error('Failed to parse initial polygon data', err);
      }
    }
  }

  saveGeofence(): void {
    const layers = this.drawnItems.getLayers();
    if (layers.length === 0) {
      this.polygonChange.emit(null);
      return;
    }
    
    // Get the first drawn polygon layer
    const layer = layers[0] as any;
    if (layer.toGeoJSON) {
      const geoJson = layer.toGeoJSON();
      
      geoJson.properties = geoJson.properties || {};
      
      let shapeType = 'polygon';
      if (layer instanceof L.Circle) {
        shapeType = 'circle';
        geoJson.properties.radius = layer.getRadius();
      } else if (layer instanceof L.Rectangle) {
        shapeType = 'rectangle';
      } else if (layer instanceof L.Polygon) {
        const coords = geoJson.geometry?.coordinates?.[0];
        // In GeoJSON, a triangle's linear ring has 4 points (3 vertices + 1 closing point)
        if (coords && coords.length === 4) {
          shapeType = 'triangle';
        }
      } else if (layer instanceof L.Polyline) {
        shapeType = 'polyline';
      } else if (layer instanceof L.Marker) {
        shapeType = 'marker';
      }
      
      // Emit the raw GeoJSON and the separate shapeType
      this.polygonChange.emit({
         polygon: JSON.stringify(geoJson),
         shapeType: shapeType
      });
    }
  }

  clearGeofence(): void {
    this.drawnItems.clearLayers();
    this.centerMarkers.clearLayers();
    this.polygonChange.emit(null);
    this.clear.emit();
  }
}
