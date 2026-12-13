import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GP } from './src/config';
import { loadEntries, saveEntry, syncPending } from './src/storage';
import { PROBLEMS, type Problem, type SurveyEntry } from './src/types';

const MOBILE_RE = /^[6-9][0-9]{9}$/;

export default function App() {
  const [worker, setWorker] = useState('');
  const [house, setHouse] = useState('');
  const [person, setPerson] = useState('');
  const [mobile, setMobile] = useState('');
  const [hasWa, setHasWa] = useState(true);
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState<Problem | ''>('');
  const [detail, setDetail] = useState('');
  const [meeting, setMeeting] = useState<SurveyEntry['meeting']>('Pata nahi');
  const [entries, setEntries] = useState<SurveyEntry[]>([]);

  useEffect(() => {
    loadEntries().then(setEntries);
    syncPending().catch(() => undefined); // net ho to purana data bhej do
  }, []);

  const optin = entries.filter((e) => e.consent).length;
  const waCount = entries.filter((e) => e.hasWhatsapp).length;
  const coverPct = Math.min(100, Math.round((entries.length / GP.households2011) * 100));

  async function onSubmit() {
    if (!worker.trim()) return Alert.alert('Ruko', 'Karyakarta ka naam likho');
    if (!house.trim()) return Alert.alert('Ruko', 'Ghar number / mohalla likho');
    if (!person.trim()) return Alert.alert('Ruko', 'Sampark karne wale ka naam likho');
    if (!MOBILE_RE.test(mobile.trim()))
      return Alert.alert('Galat number', 'Sahi 10 ank ka mobile number dalo');
    if (!consent) return Alert.alert('Haan chahiye', 'Pehle sampark ke liye haan tick karo');
    if (!problem) return Alert.alert('Ruko', 'Sabse badi problem chuno');

    const entry: SurveyEntry = {
      gpLgdCode: GP.gpLgdCode,
      worker: worker.trim(),
      house: house.trim(),
      person: person.trim(),
      mobile: mobile.trim(),
      hasWhatsapp: hasWa,
      consent,
      problem,
      detail: detail.trim(),
      meeting,
      createdAt: new Date().toISOString(),
      synced: false,
    };
    const all = await saveEntry(entry);
    setEntries(all);
    syncPending().catch(() => undefined);
    setHouse(''); setPerson(''); setMobile(''); setDetail(''); setProblem(''); setConsent(false);
    Alert.alert('Save ho gaya 🙏', 'Dhanyavaad! Admin Panel me dikhega.');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.wrap}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>🙏 {GP.nameOfficial}</Text>
        <Text style={styles.sub}>
          {GP.blockName}, {GP.districtName} | GP Code {GP.gpLgdCode}
        </Text>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{entries.length}</Text>
          <Text style={styles.statLbl}>Kul Entry</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{optin}</Text>
          <Text style={styles.statLbl}>Haan Wale</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{waCount}</Text>
          <Text style={styles.statLbl}>WhatsApp</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{coverPct}%</Text>
          <Text style={styles.statLbl}>Ghar Cover ({GP.households2011})</Text>
        </View>
      </View>

      <Text style={styles.h2}>Ghar Sampark Survey</Text>

      <Text style={styles.label}>Karyakarta ka naam *</Text>
      <TextInput style={styles.input} value={worker} onChangeText={setWorker} placeholder="Apna naam likhein" />

      <Text style={styles.label}>Ghar number / Mohalla *</Text>
      <TextInput style={styles.input} value={house} onChangeText={setHouse} placeholder="Ej. 12, purvi mohalla" />

      <Text style={styles.label}>Sampark karne wale ka naam *</Text>
      <TextInput style={styles.input} value={person} onChangeText={setPerson} placeholder="Ghar wale ka naam" />

      <Text style={styles.label}>Mobile number (10 ank) *</Text>
      <TextInput
        style={styles.input}
        value={mobile}
        onChangeText={(t) => setMobile(t.replace(/[^0-9]/g, '').slice(0, 10))}
        keyboardType="number-pad"
        placeholder="98XXXXXXXX"
      />

      <Text style={styles.label}>Is number par WhatsApp hai?</Text>
      <View style={styles.row}>
        <Chip label="Haan" active={hasWa} onPress={() => setHasWa(true)} />
        <Chip label="Nahi" active={!hasWa} onPress={() => setHasWa(false)} />
      </View>

      <Pressable style={styles.consent} onPress={() => setConsent(!consent)}>
        <Text style={styles.checkbox}>{consent ? '☑' : '☐'}</Text>
        <Text style={styles.consentText}>
          Main sampark ke liye haan bolta/bolti hoon *
        </Text>
      </Pressable>
      <Text style={styles.hint}>Bina haan ke record save nahi hoga. Aadhaar kabhi mat lo.</Text>

      <Text style={styles.label}>Sabse badi problem *</Text>
      <View style={styles.chips}>
        {PROBLEMS.map((p) => (
          <Chip key={p} label={p} active={problem === p} onPress={() => setProblem(p)} />
        ))}
      </View>

      <Text style={styles.label}>Problem ki detail</Text>
      <TextInput
        style={[styles.input, styles.area]}
        value={detail}
        onChangeText={setDetail}
        placeholder="2 line me likhein"
        multiline
      />

      <Text style={styles.label}>Ummeedwar se milna / sabha me aana chahte hain?</Text>
      <View style={styles.row}>
        {(['Haan', 'Nahi', 'Pata nahi'] as const).map((m) => (
          <Chip key={m} label={m} active={meeting === m} onPress={() => setMeeting(m)} />
        ))}
      </View>

      <Pressable style={styles.button} onPress={onSubmit}>
        <Text style={styles.buttonText}>Save Karo ✓</Text>
      </Pressable>

      <Text style={styles.h2}>Aaj ki Entries</Text>
      {entries.length === 0 ? (
        <Text style={styles.hint}>Abhi koi entry nahi hai. Upar form bharo.</Text>
      ) : (
        [...entries].reverse().map((e, i) => (
          <View key={`${e.mobile}-${e.createdAt}-${i}`} style={styles.entry}>
            <Text style={styles.entryTitle}>{e.person} • {e.mobile}</Text>
            <Text style={styles.hint}>{e.house} | {e.problem} | {e.worker}</Text>
          </View>
        ))
      )}
      <Text style={styles.hint}>
        Offline mode: net na ho to bhi save hoga, net aate hi Admin Panel par sync hoga.
      </Text>
    </ScrollView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f3f6fb' },
  wrap: { padding: 16, paddingBottom: 40 },
  header: { backgroundColor: '#14532d', borderRadius: 14, padding: 16, marginBottom: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  sub: { color: '#d1fae5', fontSize: 13, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 10, alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '700', color: '#14532d' },
  statLbl: { fontSize: 11, color: '#5b6b82', textAlign: 'center' },
  h2: { fontSize: 18, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  label: { fontWeight: '600', fontSize: 14, marginTop: 12, marginBottom: 5 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, fontSize: 16 },
  area: { minHeight: 56 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#94a3b8', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#14532d', borderColor: '#14532d' },
  chipText: { fontSize: 14, color: '#334155' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  checkbox: { fontSize: 22 },
  consentText: { fontSize: 14, fontWeight: '600' },
  hint: { fontSize: 12, color: '#5b6b82', marginTop: 4 },
  button: { backgroundColor: '#15803d', borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 18 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  entry: { backgroundColor: '#fff', borderRadius: 10, padding: 10, marginBottom: 8 },
  entryTitle: { fontWeight: '700', fontSize: 14 },
});
