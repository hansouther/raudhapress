import { useState } from "react";
import { Upload, X, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg, fileUrl } from "@/lib/api";

const isImage = (name = "") => /\.(jpe?g|png|webp)$/i.test(name);

export const FileDrop = ({ label, hint, accept, multiple = false, value, onChange, testid, max = 30 }) => {
  const [busy, setBusy] = useState(false);
  const files = multiple ? value || [] : value ? [value] : [];

  const upload = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (!picked.length) return;
    setBusy(true);
    try {
      const uploaded = [];
      for (const f of picked.slice(0, max - files.length)) {
        const fd = new FormData();
        fd.append("file", f);
        const { data } = await api.post("/uploads", fd);
        uploaded.push(data);
      }
      onChange(multiple ? [...files, ...uploaded] : uploaded[0]);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = (url) => onChange(multiple ? files.filter((f) => f.url !== url) : null);

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink-800">{label}</p>
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-paper-400 bg-paper-50 px-4 py-6 text-center transition-colors duration-200 hover:border-terracotta-600 hover:bg-terracotta-50"
        data-testid={`${testid}-dropzone`}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-terracotta-600" /> : <Upload className="h-5 w-5 text-terracotta-600" />}
        <span className="text-sm text-ink-700">{busy ? "Mengunggah..." : "Klik untuk memilih file"}</span>
        {hint && <span className="text-xs text-ink-500">{hint}</span>}
        <input type="file" className="hidden" accept={accept} multiple={multiple} onChange={upload} disabled={busy} data-testid={`${testid}-input`} />
      </label>
      {files.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" data-testid={`${testid}-list`}>
          {files.map((f) => (
            <div key={f.url} className="group relative border border-paper-300 bg-white">
              {isImage(f.name || f.url) ? (
                <img src={fileUrl(f.url)} alt={f.name} className="h-20 w-20 object-cover" />
              ) : (
                <div className="flex h-20 w-40 items-center gap-2 px-3 text-xs text-ink-700">
                  <FileText className="h-5 w-5 shrink-0 text-terracotta-600" />
                  <span className="line-clamp-2 break-all">{f.name}</span>
                </div>
              )}
              <button type="button" onClick={() => remove(f.url)} data-testid={`${testid}-remove`}
                className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-white">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
