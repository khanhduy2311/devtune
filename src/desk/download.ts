export function downloadText(
  name: string,
  value: string,
  type = "text/markdown",
) {
  const data = new Blob([value], { type: type + ";charset=utf-8" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
