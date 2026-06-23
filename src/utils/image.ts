export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        resolve(result);
      } else {
        reject(new Error('No se pudo leer el archivo como base64'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsDataURL(file);
  });
}

export function validateImageFile(file: File, maxSizeMB: number): string | null {
  if (!file.type.startsWith('image/')) {
    return `El archivo "${file.name}" no es una imagen válida`;
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `La imagen "${file.name}" supera el límite de ${maxSizeMB}MB`;
  }
  return null;
}
