// The browser draws the Persian text to an image first, then the image goes into the PDF.
// This keeps right-to-left shaping correct, which PDF text libraries do not handle well.
export async function downloadElementAsPdf(element: HTMLElement, filename: string) {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const blank = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const image = await toJpeg(element, { pixelRatio: 2, quality: 0.92, backgroundColor: "#ffffff", imagePlaceholder: blank });

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const width = pdf.internal.pageSize.getWidth() - 20;
  const height = (element.offsetHeight / element.offsetWidth) * width;
  pdf.addImage(image, "JPEG", 10, 10, width, height);
  pdf.save(filename);
}
