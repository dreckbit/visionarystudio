export type ImageEffort = 'low' | 'medium' | 'high';

export type AspectRatio = '16:9' | '9:16' | '4:3' | '3:4' | '5:4' | '4:5' | '1:1';

export interface AiImageRequest {
  /** Text prompt describing what to generate */
  prompt: string;
  /** Reference images as base64 data URLs (e.g. "data:image/png;base64,...") */
  sourceImages?: string[];
  /** Generation quality/effort - maps to image size */
  effort: ImageEffort;
  /** Desired aspect ratio */
  aspectRatio: AspectRatio;
  /** Model/provider override */
  model?: string;
}
