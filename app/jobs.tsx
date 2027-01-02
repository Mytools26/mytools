import AsyncStorage from "./storage";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useTranslation } from "./i18n";
import { getCurrentCompanyId } from "./company";
import { buildJobPhotoPath, isCompanyScopedJobPhotoPath, JOB_PHOTOS_BUCKET, parseJobPhotoPath, resolveJobPhotoUrls } from "./jobPhotos";
import { supabase } from "./supabase";
import { showAlert } from "./utils/dialog";
import { escapeHtml, exportPdf } from "./utils/pdf";
import * as XLSX from "xlsx";

type Job = { id: string; title: string; address: string; worker: string; jobDate: string; startTime: string; endTime: string; breakMinutes: string; notes: string; photos: string[]; comments: string[]; done: boolean; createdAt: string };
const KEY = "toolsync-jobs-v1";
const parseTime = (value: string) => { const m = value.trim().match(/^(\d{1,2})[:.](\d{2})$/); if (!m) return null; const h = Number(m[1]), min = Number(m[2]); return h < 24 && min < 60 ? h * 60 + min : null; };
const totalHours = (job: Pick<Job, "startTime" | "endTime" | "breakMinutes">) => { const a = parseTime(job.startTime || ""), b = parseTime(job.endTime || ""); if (a === null || b === null) return 0; let mins = b - a; if (mins < 0) mins += 24 * 60; mins -= Number(job.breakMinutes || 0) || 0; return Math.max(0, mins) / 60; };
const fmtHours = (hours: number) => hours.toFixed(2).replace(".", ",");

export default function JobsScreen() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [worker, setWorker] = useState("");
  const [jobDate, setJobDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breakMinutes, setBreakMinutes] = useState("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [comment, setComment] = useState<Record<string,string>>({});
  // Stored photo value -> displayable URI (signed URL when possible, else the
  // stored public URL / local URI). See app/jobPhotos.ts.
  const [photoUris, setPhotoUris] = useState<Record<string,string>>({});

  const loadJobs = async () => {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) setJobs(JSON.parse(raw));
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const companyId = await getCurrentCompanyId(user.id);
    if (!companyId) return;
    const { data } = await supabase.from("jobs").select("*").eq("company_id", companyId).order("created_at", { ascending: false });
    if (data) {
      const cloudJobs = data.map((j: any) => ({ id: j.id, title: j.title, address: j.address || "", worker: j.worker || "", jobDate: j.job_date || "", startTime: j.start_time || "", endTime: j.end_time || "", breakMinutes: j.break_minutes ? String(j.break_minutes) : "", notes: j.notes || "", photos: j.photos || [], comments: j.comments || [], done: !!j.done, createdAt: j.created_at }));
      setJobs(cloudJobs);
      await AsyncStorage.setItem(KEY, JSON.stringify(cloudJobs));
    }
  };
  useEffect(() => { loadJobs(); }, []);
  useEffect(() => {
    let cancelled = false;
    const values = jobs.flatMap((j) => j.photos);
    if (values.length) {
      resolveJobPhotoUrls(values).then((resolved) => { if (!cancelled) setPhotoUris((prev) => ({ ...prev, ...resolved })); });
    }
    return () => { cancelled = true; };
  }, [jobs]);
  const persist = async (next: Job[]) => { setJobs(next); await AsyncStorage.setItem(KEY, JSON.stringify(next)); };
  const cloudUpsert = async (job: Job) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const companyId = await getCurrentCompanyId(user.id);
    if (!companyId) return;
    await supabase.from("jobs").upsert({ id: job.id.length > 20 ? job.id : undefined, company_id: companyId, created_by: user.id, title: job.title, address: job.address, worker: job.worker, job_date: job.jobDate || null, start_time: job.startTime || null, end_time: job.endTime || null, break_minutes: Number(job.breakMinutes || 0) || 0, notes: job.notes, photos: job.photos, comments: job.comments, done: job.done, updated_at: new Date().toISOString() });
    loadJobs();
  };

  const addPhoto = async (source: "camera" | "library") => {
    const perm = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showAlert("Photos", "Photo permission is needed."); return; }
    const result = source === "camera"
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled && result.assets[0]?.uri) setPhotos((p) => [...p, result.assets[0].uri]);
  };

  const uploadPhotos = async (uris: string[]) => {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return uris;
    const companyId = await getCurrentCompanyId(user.id); if (!companyId) return uris;
    const out: string[] = [];
    for (const uri of uris) {
      if (uri.startsWith("http")) { out.push(uri); continue; }
      try {
        const res = await fetch(uri); const blob = await res.blob();
        // Company-scoped path "<companyId>/<file>.jpg"; null means the
        // company id is not a UUID and the object could never be authorized
        // by the planned company-scoped storage policies, so do not upload.
        const path = buildJobPhotoPath(companyId);
        if (!path) { out.push(uri); continue; }
        const { error } = await supabase.storage.from(JOB_PHOTOS_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
        if (error) { out.push(uri); continue; }
        // Still store the public URL while the bucket is public: installed
        // app versions render jobs.photos entries directly. Display code
        // derives the path from this URL and prefers a signed URL, so the
        // bucket can later be made private without a data migration.
        const { data } = supabase.storage.from(JOB_PHOTOS_BUCKET).getPublicUrl(path); out.push(data.publicUrl);
      } catch { out.push(uri); }
    }
    return out;
  };
  const createJob = async () => {
    if (!title.trim()) { showAlert("Job", "Write job title first."); return; }
    const job: Job = { id: String(Date.now()), title: title.trim(), address: address.trim(), worker: worker.trim(), jobDate: jobDate.trim(), startTime: startTime.trim(), endTime: endTime.trim(), breakMinutes: breakMinutes.trim(), notes: notes.trim(), photos: await uploadPhotos(photos), comments: [], done: false, createdAt: new Date().toISOString() };
    await persist([job, ...jobs]); await cloudUpsert(job);
    setTitle(""); setAddress(""); setWorker(""); setJobDate(""); setStartTime(""); setEndTime(""); setBreakMinutes(""); setNotes(""); setPhotos([]);
  };

  const deleteJob = (job: Job) => {
    showAlert(t("deleteJob"), `${job.title}\n\n${t("deleteJobConfirm")}`, [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: async () => {
          // Cloud jobs have UUID ids; locally-created unsynced jobs use a
          // timestamp id and only need removing from local storage.
          if (job.id.length > 20) {
            const { data: { user } } = await supabase.auth.getUser();
            const companyId = user ? await getCurrentCompanyId(user.id) : null;
            if (!user || !companyId) { showAlert(t("error"), t("deleteJobFailed")); return; }
            const { error } = await supabase.from("jobs").delete().eq("id", job.id).eq("company_id", companyId);
            if (error) { showAlert(t("error"), t("deleteJobFailed")); return; }
            const photoPaths = job.photos
              .map((photo) => parseJobPhotoPath(photo))
              .filter((path): path is string => !!path && isCompanyScopedJobPhotoPath(path, companyId));
            if (photoPaths.length) {
              // Best effort: the job record is already deleted, so a storage
              // failure must not bring the job back in the UI.
              await supabase.storage.from(JOB_PHOTOS_BUCKET).remove(photoPaths);
            }
          }
          await persist(jobs.filter((j) => j.id !== job.id));
        },
      },
    ]);
  };

  const addComment = async (id: string) => {
    const text = (comment[id] || "").trim(); if (!text) return;
    const next = jobs.map((j) => j.id === id ? { ...j, comments: [...j.comments, text] } : j); await persist(next); const changed = next.find((j) => j.id === id); if (changed) await cloudUpsert(changed);
    setComment((c) => ({ ...c, [id]: "" }));
  };

  const hourRows = jobs.filter((j) => totalHours(j) > 0);
  const exportHoursPdf = async () => {
    const totals = new Map<string, number>();
    hourRows.forEach((j) => totals.set(j.worker || "-", (totals.get(j.worker || "-") || 0) + totalHours(j)));
    const rows = hourRows.map((j) => `<tr><td>${escapeHtml(j.jobDate)}</td><td>${escapeHtml(j.worker)}</td><td>${escapeHtml(j.title)}</td><td>${escapeHtml(j.address)}</td><td>${escapeHtml(j.startTime)}</td><td>${escapeHtml(j.endTime)}</td><td>${escapeHtml(j.breakMinutes)}</td><td>${fmtHours(totalHours(j))}</td></tr>`).join("");
    const totalRows = Array.from(totals.entries()).map(([worker, hours]) => `<p><b>${escapeHtml(worker)}</b>: ${fmtHours(hours)} h</p>`).join("");
    await exportPdf(`<html><head><meta charset="utf-8"><style>@page{size:A4 landscape;margin:24px}body{font-family:Arial,sans-serif;color:#111}h1{font-size:26px;margin:0 0 18px}table{width:100%;border-collapse:collapse;font-size:14px}th{background:#111827;color:white;text-align:left}th,td{border:1px solid #d1d5db;padding:10px}tr:nth-child(even) td{background:#f9fafb}h2{font-size:20px;margin:24px 0 8px}p{font-size:16px;margin:4px 0}</style></head><body><h1>${escapeHtml(t("workHours"))}</h1><table><tr><th>${escapeHtml(t("jobDate").split(" (")[0])}</th><th>${escapeHtml(t("jobWorker"))}</th><th>${escapeHtml(t("jobTitle"))}</th><th>${escapeHtml(t("jobAddress"))}</th><th>${escapeHtml(t("startTime").split(" (")[0])}</th><th>${escapeHtml(t("endTime").split(" (")[0])}</th><th>${escapeHtml(t("breakMinutes"))}</th><th>${escapeHtml(t("totalHours"))}</th></tr>${rows}</table><h2>${escapeHtml(t("totalHours"))}</h2>${totalRows}</body></html>`);
  };
  const exportHoursExcel = async () => {
    const totals = new Map<string, number>();
    hourRows.forEach((j) => totals.set(j.worker || "-", (totals.get(j.worker || "-") || 0) + totalHours(j)));
    const data: (string | number)[][] = [
      [t("jobDate").split(" (")[0], t("jobWorker"), t("jobTitle"), t("jobAddress"), t("startTime").split(" (")[0], t("endTime").split(" (")[0], t("breakMinutes"), t("totalHours")],
      ...hourRows.map((j) => [j.jobDate, j.worker, j.title, j.address, j.startTime, j.endTime, Number(j.breakMinutes || 0) || 0, Number(totalHours(j).toFixed(2))]),
      [],
      [t("totalHours")],
      ...Array.from(totals.entries()).map(([worker, hours]) => [worker, Number(hours.toFixed(2))]),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(data);
    sheet["!cols"] = [{ wch: 14 }, { wch: 18 }, { wch: 24 }, { wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 16 }, { wch: 14 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, t("workHours"));
    if (Platform.OS === "web") { XLSX.writeFile(workbook, "work-hours.xlsx"); return; }
    const bytes = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const file = new File(Paths.cache, "work-hours.xlsx");
    file.create({ overwrite: true });
    file.write(new Uint8Array(bytes));
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dialogTitle: t("workHours"), UTI: "org.openxmlformats.spreadsheetml.sheet" });
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>‹ {t("back")}</Text></TouchableOpacity>
      <Text style={styles.title}>{t("jobs")}</Text>
      <Text style={styles.subtitle}>{t("jobsHint")}</Text>

      <View style={styles.card}>
        <TextInput style={styles.input} placeholder={t("jobTitle")} placeholderTextColor="#888" value={title} onChangeText={setTitle} />
        <TextInput style={styles.input} placeholder={t("jobAddress")} placeholderTextColor="#888" value={address} onChangeText={setAddress} />
        <TextInput style={styles.input} placeholder={t("jobWorker")} placeholderTextColor="#888" value={worker} onChangeText={setWorker} />
        <TextInput style={styles.input} placeholder={t("jobDate")} placeholderTextColor="#888" value={jobDate} onChangeText={setJobDate} keyboardType="numbers-and-punctuation" />
        <View style={styles.timeRow}>
          <TextInput style={[styles.input, styles.timeInput]} placeholder={t("startTime")} placeholderTextColor="#888" value={startTime} onChangeText={setStartTime} keyboardType="numbers-and-punctuation" />
          <TextInput style={[styles.input, styles.timeInput]} placeholder={t("endTime")} placeholderTextColor="#888" value={endTime} onChangeText={setEndTime} keyboardType="numbers-and-punctuation" />
          <TextInput style={[styles.input, styles.timeInput]} placeholder={t("breakMinutes")} placeholderTextColor="#888" value={breakMinutes} onChangeText={setBreakMinutes} keyboardType="number-pad" />
        </View>
        {(startTime || endTime) ? <Text style={styles.totalText}>⏱️ {t("totalHours")}: {fmtHours(totalHours({ startTime, endTime, breakMinutes }))}</Text> : null}
        <TextInput style={[styles.input, styles.notes]} placeholder={t("jobNotes")} placeholderTextColor="#888" value={notes} onChangeText={setNotes} multiline />
        <View style={styles.photoRow}>{photos.map((uri) => <Image key={uri} source={{ uri }} style={styles.photo} />)}</View>
        <TouchableOpacity style={styles.secondary} onPress={() => addPhoto("camera")}><Text style={styles.secondaryText}>📷 {t("takePhoto")}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.secondary} onPress={() => addPhoto("library")}><Text style={styles.secondaryText}>🖼️ {t("addGallery")}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.primary} onPress={createJob}><Text style={styles.primaryText}>{t("createJob")}</Text></TouchableOpacity>
      </View>

      {hourRows.length ? <View style={styles.card}><Text style={styles.jobTitle}>⏱️ {t("workHours")}</Text><TouchableOpacity style={styles.secondary} onPress={exportHoursPdf}><Text style={styles.secondaryText}>{t("exportPdf")}</Text></TouchableOpacity><TouchableOpacity style={styles.secondary} onPress={exportHoursExcel}><Text style={styles.secondaryText}>{t("exportExcel")}</Text></TouchableOpacity></View> : null}
      {jobs.map((job) => (
        <View key={job.id} style={styles.card}>
          <Text style={styles.jobTitle}>{job.done ? "✅ " : ""}{job.title}</Text>
          {!!job.address && <Text style={styles.meta}>📍 {job.address}</Text>}
          {!!job.worker && <Text style={styles.meta}>👷 {job.worker}</Text>}
          {!!job.jobDate && <Text style={styles.meta}>📅 {job.jobDate}</Text>}
          {(job.startTime || job.endTime) ? <Text style={styles.meta}>⏱️ {job.startTime} - {job.endTime}{job.breakMinutes ? ` · ${t("breakMinutes")}: ${job.breakMinutes}` : ""} · {t("totalHours")}: {fmtHours(totalHours(job))}</Text> : null}
          {!!job.notes && <Text style={styles.notesText}>{job.notes}</Text>}
          <View style={styles.photoRow}>{job.photos.map((uri) => <Image key={uri} source={{ uri: photoUris[uri] || uri }} style={styles.photo} />)}</View>
          {job.comments.map((c, i) => <Text key={i} style={styles.comment}>💬 {c}</Text>)}
          <View style={styles.commentRow}>
            <TextInput style={styles.commentInput} placeholder={t("comment")} placeholderTextColor="#888" value={comment[job.id] || ""} onChangeText={(v) => setComment((c) => ({ ...c, [job.id]: v }))} />
            <TouchableOpacity style={styles.send} onPress={() => addComment(job.id)}><Text style={styles.sendText}>{t("send")}</Text></TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.secondary} onPress={async () => { const next = jobs.map((j) => j.id === job.id ? { ...j, done: !j.done } : j); await persist(next); const changed = next.find((j) => j.id === job.id); if (changed) await cloudUpsert(changed); }}><Text style={styles.secondaryText}>{job.done ? t("reopen") : t("markDone")}</Text></TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={() => deleteJob(job)}><Text style={styles.deleteText}>🗑️ {t("deleteJob")}</Text></TouchableOpacity>
        </View>
      ))}
      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020b1f", padding: 20 },
  back: { color: "#93c5fd", fontSize: 18, marginTop: 54, marginBottom: 10 },
  title: { color: "white", fontSize: 38, fontWeight: "bold" },
  subtitle: { color: "#9ca3af", fontSize: 16, marginBottom: 18, marginTop: 4 },
  card: { backgroundColor: "#111c34", borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "#1f2937" },
  input: { backgroundColor: "#020b1f", color: "white", padding: 15, borderRadius: 14, fontSize: 17, marginBottom: 12 },
  notes: { minHeight: 80, textAlignVertical: "top" },
  timeRow: { flexDirection: "row", gap: 8 },
  timeInput: { flex: 1 },
  totalText: { color: "#fdba74", fontSize: 16, fontWeight: "bold", marginBottom: 12 },
  primary: { backgroundColor: "#ff6b00", padding: 17, borderRadius: 16, alignItems: "center", marginTop: 12 },
  primaryText: { color: "white", fontSize: 19, fontWeight: "bold" },
  secondary: { borderColor: "#374151", borderWidth: 1, padding: 14, borderRadius: 14, alignItems: "center", marginTop: 10 },
  secondaryText: { color: "white", fontSize: 16, fontWeight: "bold" },
  deleteButton: { borderColor: "#7f1d1d", backgroundColor: "#2a0f14", borderWidth: 1, padding: 14, borderRadius: 14, alignItems: "center", marginTop: 10 },
  deleteText: { color: "#fca5a5", fontSize: 16, fontWeight: "bold" },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginVertical: 6 },
  photo: { width: 86, height: 86, borderRadius: 14 },
  jobTitle: { color: "white", fontSize: 24, fontWeight: "bold", marginBottom: 6 },
  meta: { color: "#d1d5db", fontSize: 16, marginBottom: 4 },
  notesText: { color: "white", fontSize: 16, marginVertical: 8 },
  comment: { color: "#d1d5db", fontSize: 15, marginTop: 6 },
  commentRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  commentInput: { flex: 1, backgroundColor: "#020b1f", color: "white", padding: 13, borderRadius: 12, fontSize: 16 },
  send: { backgroundColor: "#2563eb", borderRadius: 12, paddingHorizontal: 18, justifyContent: "center" },
  sendText: { color: "white", fontWeight: "bold" },
});
