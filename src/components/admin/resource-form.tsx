"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { AlertTriangle, Save, Trash2, ArrowLeft, Upload, Check } from "lucide-react";
import { saveResource, deleteResource, type ActionState } from "@/app/admin/actions";
import type { Field, Resource } from "@/lib/resources";
import { cn } from "@/lib/utils";

const initial: ActionState = { ok: false, message: "" };

type Props = {
  resource: Resource;
  id?: string;
  values: Record<string, string | number | boolean | null>;
  relationOptions: Record<string, { value: string; label: string }[]>;
  canDelete: boolean;
};

export function ResourceForm({ resource, id, values, relationOptions, canDelete }: Props) {
  const [state, action, pending] = useActionState(saveResource, initial);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  const inputCls = "admin-input";
  const errorCls = "mt-1 text-[10.5px] text-red-2";

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="__resource" value={resource.key} />
      {id && <input type="hidden" name="__id" value={id} />}

      {state.message && !state.ok && (
        <div className="flex items-start gap-2 border border-red/30 bg-red/[0.07] px-4 py-3 text-[12px] text-red-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.message}
        </div>
      )}

      <div className="admin-card p-5 lg:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {resource.fields.map((field) => {
            const span = field.span === 2 ? "sm:col-span-2" : "";
            const value = values[field.name];
            return (
              <div key={field.name} className={span}>
                <label htmlFor={field.name} className="admin-label">
                  {field.label} {field.required && <span className="text-red">*</span>}
                </label>
                <FieldInput
                  field={field}
                  value={value}
                  className={inputCls}
                  relationOptions={relationOptions[field.name] ?? []}
                  preview={previews[field.name]}
                  onFile={(name, file) => {
                    if (!file) return;
                    const url = URL.createObjectURL(file);
                    setPreviews((p) => ({ ...p, [name]: url }));
                  }}
                />
                {field.help && <p className="mt-1.5 text-[10.5px] leading-relaxed text-white/25">{field.help}</p>}
                {state.errors?.[field.name] && <p className={errorCls}>{state.errors[field.name]}</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/admin/${resource.key}`} className="flex items-center gap-1.5 border border-white/10 px-3 py-2 text-[11.5px] text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3 w-3" /> Kembali
        </Link>
        <div className="flex items-center gap-2">
          {id && canDelete && (
            <button
              type="submit"
              formAction={deleteResource}
              formNoValidate
              onClick={(e) => {
                if (!window.confirm("Hapus data ini secara permanen?")) e.preventDefault();
              }}
              className="flex items-center gap-1.5 border border-red/30 px-3 py-2.5 text-[11px] uppercase tracking-[0.1em] text-red transition hover:bg-red hover:text-ink"
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </button>
          )}
          <button type="submit" disabled={pending} className="btn !px-5 !py-2.5 text-[11px] disabled:opacity-60">
            <Save className="h-3.5 w-3.5" /> {pending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </form>
  );
}

function FieldInput({
  field,
  value,
  className,
  relationOptions,
  preview,
  onFile,
}: {
  field: Field;
  value: string | number | boolean | null | undefined;
  className: string;
  relationOptions: { value: string; label: string }[];
  preview?: string;
  onFile: (name: string, file: File | null) => void;
}) {
  switch (field.type) {
    case "textarea":
    case "richtext":
      return (
        <textarea
          id={field.name}
          name={field.name}
          rows={field.rows ?? 4}
          defaultValue={value == null ? "" : String(value)}
          placeholder={field.placeholder}
          className={cn(className, "resize-y")}
        />
      );
    case "select":
      return (
        <select id={field.name} name={field.name} defaultValue={value == null ? "" : String(value)} className={className}>
          <option value="">— pilih —</option>
          {field.options?.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      );
    case "multiselect":
      return <MultiSelectInput name={field.name} options={field.options ?? []} initialValue={value == null ? "" : String(value)} className={className} />;
    case "relation":
      return (
        <select id={field.name} name={field.name} defaultValue={value == null ? "" : String(value)} className={className}>
          <option value="">— pilih —</option>
          {relationOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    case "switch":
      return (
        <label className="flex cursor-pointer items-center gap-2.5 py-2">
          <input type="checkbox" name={field.name} defaultChecked={Boolean(value)} className="h-4 w-4 accent-[#f5e400]" />
          <span className="text-[11.5px] text-white/50">Aktifkan</span>
        </label>
      );
    case "number":
      return <input id={field.name} name={field.name} type="number" defaultValue={value == null ? "" : String(value)} className={className} />;
    case "date":
      return <input id={field.name} name={field.name} type="date" defaultValue={value == null ? "" : String(value)} className={className} />;
    case "datetime":
      return <input id={field.name} name={field.name} type="datetime-local" defaultValue={value == null ? "" : String(value)} className={className} />;
    case "password":
      return <input id={field.name} name={field.name} type="password" autoComplete="new-password" placeholder="••••••••" className={className} />;
    case "image":
    case "file":
      return (
        <ImageOrFileField
          field={field}
          value={value}
          preview={preview}
          className={className}
          onFile={onFile}
        />
      );
    default:
      return <input id={field.name} name={field.name} defaultValue={value == null ? "" : String(value)} placeholder={field.placeholder} className={className} />;
  }
}

function MultiSelectInput({
  name,
  options,
  initialValue,
}: {
  name: string;
  options: string[];
  initialValue: string;
  className: string;
}) {
  const initialTokens = initialValue
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const [selected, setSelected] = useState<string[]>(() => initialTokens.filter((t) => options.includes(t)));

  const toggle = (opt: string) => {
    setSelected((prev) => (prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]));
  };

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={selected.join(", ")} />
      <div className="grid max-h-[210px] gap-1.5 overflow-y-auto border border-white/10 bg-black/25 p-2.5 sm:grid-cols-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              className={cn(
                "flex items-center gap-2 border px-2.5 py-1.5 text-left text-[11.5px] transition",
                active
                  ? "border-red bg-red/15 text-white"
                  : "border-white/8 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white"
              )}
            >
              <span
                className={cn(
                  "grid h-3.5 w-3.5 shrink-0 place-items-center border",
                  active ? "border-red bg-red text-ink" : "border-white/25 bg-black/30"
                )}
              >
                {active && <Check className="h-2.5 w-2.5" />}
              </span>
              <span className="truncate">{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ImageOrFileField({
  field,
  value,
  preview,
  className,
  onFile,
}: {
  field: Field;
  value: unknown;
  preview?: string;
  className: string;
  onFile: (name: string, file: File | null) => void;
}) {
  const [textVal, setTextVal] = useState(value == null ? "" : String(value));
  const fileRef = useRef<HTMLInputElement | null>(null);
  const displaySrc = preview || (textVal && textVal.match(/\.(jpg|jpeg|png|webp|svg)$/i) ? textVal : "");

  const clearMedia = () => {
    setTextVal("");
    if (fileRef.current) fileRef.current.value = "";
    onFile(field.name, null);
  };

  return (
    <div className="space-y-2">
      <input
        id={field.name}
        name={field.name}
        value={textVal}
        onChange={(e) => setTextVal(e.target.value)}
        placeholder="/img/namafile.jpg atau https://…"
        className={className}
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 border border-dashed border-white/15 px-3 py-2 text-[10.5px] text-white/40 transition hover:border-white/30 hover:text-white/70">
          <Upload className="h-3 w-3" /> Unggah berkas
          <input
            ref={fileRef}
            type="file"
            name={`${field.name}__file`}
            className="hidden"
            accept={field.type === "image" ? "image/*" : "image/*,.pdf,.doc,.docx,.xls,.xlsx"}
            onChange={(e) => onFile(field.name, e.target.files?.[0] ?? null)}
          />
        </label>
        {(textVal || preview) && (
          <button
            type="button"
            onClick={clearMedia}
            className="inline-flex items-center gap-1.5 border border-red/30 px-3 py-2 text-[10.5px] text-red-2 transition hover:bg-red/15"
          >
            <Trash2 className="h-3 w-3" /> Hapus {field.type === "image" ? "poster" : "berkas"}
          </button>
        )}
        <span className="text-[10px] text-white/25">Maks. 8 MB</span>
      </div>
      {displaySrc && (
        <div className="mt-2 inline-block border border-white/10 bg-[#050608] p-1.5">
          <img src={displaySrc} alt="" className="max-h-40 w-auto object-contain" />
        </div>
      )}
    </div>
  );
}
