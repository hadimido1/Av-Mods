export const compressImage = (file: File, maxWidth = 1000, maxQuality = 0.75): Promise<string> => {
  return new Promise((resolve, reject) => {
    // Check file size: Limit raw upload to 10MB before client compression
    if (file.size > 10 * 1024 * 1024) {
      return reject(new Error("حجم الصورة كبير جداً (الأقصى 10MB)"));
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return reject(new Error("Canvas context error"));
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Convert to highly compressed lightweight JPEG data URL (~100KB-200KB)
        const compressedDataUrl = canvas.toDataURL("image/jpeg", maxQuality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error("فشل في معالجة الصورة"));
    };
    reader.onerror = () => reject(new Error("فشل في قراءة الملف"));
  });
};
