
export interface ShelfItem {
  brand: string;
  share: number;
  count: number;
  price?: number; // Price per item, optional
}

export interface Geolocation {
  latitude: number;
  longitude: number;
  name: string;
  accuracy?: number; // Accuracy in meters
}

export interface HeatmapZone {
  row: number;
  col: number;
  score: number; // Attention score from 1-10
}

export interface Audit {
  id: string;
  timestamp: number;
  image: string; // base64 encoded image
  analysis: ShelfItem[];
  location?: Geolocation;
  heatmap?: HeatmapZone[];
  recommendations?: string[];
}