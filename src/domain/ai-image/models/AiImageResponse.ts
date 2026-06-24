export interface AiImageResponse {
  /** Generated image as base64 string (without data URL prefix) */
  imageData: string;
  /** MIME type of the generated image */
  mimeType: string;
  /** Optional text response from the model (e.g. description of the image) */
  stepText?: string;
  /** Raw API response for debugging */
  raw?: unknown;
}
