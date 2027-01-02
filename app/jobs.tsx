import AsyncStorage from "./storage";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useTranslation } from "./i18n";
import { getCurrentCompanyId } from "./company";
import { buildJobPhotoPath, isCompanyScopedJobPhotoPath, JOB_PHOTOS_BUCKET, parseJobPhotoPath, resolveJobPhotoUrls } from "./jobPhotos";
import { supabase } from "./supabase";
import { showAlert } from "./utils/dialog";

type Job = { id: string; title: string; address: string; worker: string; jobDate: string; notes: string; photos: string[]; comments: string[]; done: boolean; createdAt: string };
const KEY = "toolsync-jobs-v1";

export default function JobsScreen() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [worker, setWorker] = useState("");
  const [jobDate, setJobDate] = useState("");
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
      const cloudJobs = data.map((j: any) => ({ id: j.id, title: j.title, address: j.address || "", worker: j.worker || "", jobDate: j.job_date || "", notes: j.notes || "", photos: j.photos || [], comments: j.comments || [], done: !!j.done, createdAt: j.created_at }));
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
    await supabase.from("jobs").upsert({ id: job.id.length > 20 ? job.id : undefined, company_id: companyId, created_by: user.id, title: job.title, address: job.address, worker: job.worker, job_date: job.jobDate || null, notes: job.notes, photos: job.photos, comments: job.comments, done: job.done, updated_at: new Date().toISOString() });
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
    const job: Job = { id: String(Date.now()), title: title.trim(), address: address.trim(), worker: worker.trim(), jobDate: jobDate.trim(), notes: notes.trim(), photos: await uploadPhotos(photos), comments: [], done: false, createdAt: new Date().toISOString() };
    await persist([job, ...jobs]); await cloudUpsert(job);
    setTitle(""); setAddress(""); setWorker(""); setJobDate(""); setNotes(""); setPhotos([]);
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
        <TextInput style={[styles.input, styles.notes]} placeholder={t("jobNotes")} placeholderTextColor="#888" value={notes} onChangeText={setNotes} multiline />
        <View style={styles.photoRow}>{photos.map((uri) => <Image key={uri} source={{ uri }} style={styles.photo} />)}</View>
        <TouchableOpacity style={styles.secondary} onPress={() => addPhoto("camera")}><Text style={styles.secondaryText}>📷 {t("takePhoto")}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.secondary} onPress={() => addPhoto("library")}><Text style={styles.secondaryText}>🖼️ {t("addGallery")}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.primary} onPress={createJob}><Text style={styles.primaryText}>{t("createJob")}</Text></TouchableOpacity>
      </View>

      {jobs.map((job) => (
        <View key={job.id} style={styles.card}>
          <Text style={styles.jobTitle}>{job.done ? "✅ " : ""}{job.title}</Text>
          {!!job.address && <Text style={styles.meta}>📍 {job.address}</Text>}
          {!!job.worker && <Text style={styles.meta}>👷 {job.worker}</Text>}
          {!!job.jobDate && <Text style={styles.meta}>📅 {job.jobDate}</Text>}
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
