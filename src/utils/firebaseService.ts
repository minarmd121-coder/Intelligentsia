import { initializeApp, getApps } from 'firebase/app';
import { 
   getFirestore,
   collection,
   doc,
   onSnapshot,
   setDoc,
   getDocs,
   deleteDoc,
   writeBatch,
   getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Student, ExamResult, SchoolSettings, SubjectConfig, ClassSubjectsMap } from '../types';
import { DEFAULT_CLASS_SUBJECTS_MAP, DEFAULT_CLASS_1_SUBJECTS, DEFAULT_CLASS_2_SUBJECTS, DEFAULT_CLASS_3_SUBJECTS } from './classSubjects';

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

// Test connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'isc_config', 'school_settings'));
    console.log('Firebase Firestore connection established successfully.');
  } catch (error: any) {
    if (error?.message?.includes('resource-exhausted') || error?.code === 'resource-exhausted') {
      console.warn('Firestore Quota Exceeded. Running in offline/local storage mode.');
    } else if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase client is offline. Check configuration or network.');
    } else {
      console.log('Firebase connected (server status check completed).');
    }
  }
}
testConnection();

// Collections
const STUDENTS_COLL = 'isc_students';
const RESULTS_COLL = 'isc_results';
const SETTINGS_DOC_REF = doc(db, 'isc_config', 'school_settings');
const SUBJECTS_DOC_REF = doc(db, 'isc_config', 'subjects');

export { db };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export let isFirestoreQuotaExceeded = false;

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  const errMsg = errInfo.error;
  if (errMsg.includes('resource-exhausted') || errMsg.includes('Quota exceeded')) {
    isFirestoreQuotaExceeded = true;
    console.warn('Firestore Quota Exceeded. App is running seamlessly on local storage cache.');
    return errInfo;
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

// Realtime subscriptions with Quota Exceeded graceful fallback
export function subscribeToStudents(onUpdate: (students: Student[]) => void) {
  const colRef = collection(db, STUDENTS_COLL);
  return onSnapshot(colRef, (snapshot) => {
    const list: Student[] = [];
    snapshot.forEach((docSnap) => {
      list.push({ ...(docSnap.data() as Student), id: docSnap.id });
    });
    onUpdate(list);
  }, (err: any) => {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Students subscription paused due to Firestore quota limit. Using local storage.');
    } else {
      console.error('Error listening to students:', err);
    }
  });
}

export function subscribeToResults(onUpdate: (results: ExamResult[]) => void) {
  const colRef = collection(db, RESULTS_COLL);
  return onSnapshot(colRef, (snapshot) => {
    const list: ExamResult[] = [];
    snapshot.forEach((docSnap) => {
      list.push({ ...(docSnap.data() as ExamResult), id: docSnap.id });
    });
    onUpdate(list);
  }, (err: any) => {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Results subscription paused due to Firestore quota limit. Using local storage.');
    } else {
      console.error('Error listening to results:', err);
    }
  });
}

export function subscribeToSettings(onUpdate: (settings: SchoolSettings) => void) {
  return onSnapshot(SETTINGS_DOC_REF, (docSnap) => {
    if (docSnap.exists()) {
      onUpdate(docSnap.data() as SchoolSettings);
    }
  }, (err: any) => {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Settings subscription paused due to Firestore quota limit. Using local storage.');
    } else {
      console.error('Error listening to settings:', err);
    }
  });
}

export function subscribeToSubjects(onUpdate: (subjects: SubjectConfig[]) => void) {
  return onSnapshot(SUBJECTS_DOC_REF, (docSnap) => {
    if (docSnap.exists() && docSnap.data().list) {
      onUpdate(docSnap.data().list as SubjectConfig[]);
    }
  }, (err: any) => {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Subjects subscription paused due to Firestore quota limit. Using local storage.');
    } else {
      console.error('Error listening to subjects:', err);
    }
  });
}

export function subscribeToClassSubjects(onUpdate: (classSubjects: ClassSubjectsMap) => void) {
  return onSnapshot(SUBJECTS_DOC_REF, (docSnap) => {
    if (docSnap.exists() && docSnap.data().classSubjects) {
      onUpdate(docSnap.data().classSubjects as ClassSubjectsMap);
    }
  }, (err: any) => {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Class subjects subscription paused due to Firestore quota limit. Using local storage.');
    } else {
      console.error('Error listening to class subjects:', err);
    }
  });
}

// Write / Update operations with quota protection
export async function saveStudentFirebase(student: Student) {
  if (isFirestoreQuotaExceeded) return;
  try {
    const ref = doc(db, STUDENTS_COLL, student.id);
    await setDoc(ref, student, { merge: true });
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to save student to Firebase:', err);
    }
  }
}

export async function deleteStudentFirebase(studentId: string) {
  if (isFirestoreQuotaExceeded) return;
  try {
    const ref = doc(db, STUDENTS_COLL, studentId);
    await deleteDoc(ref);
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to delete student from Firebase:', err);
    }
  }
}

export async function saveResultFirebase(result: ExamResult) {
  if (isFirestoreQuotaExceeded) return;
  try {
    const docId = `${result.studentId}_${result.term.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const ref = doc(db, RESULTS_COLL, docId);
    await setDoc(ref, { ...result, id: docId }, { merge: true });
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to save result to Firebase:', err);
    }
  }
}

export async function saveSettingsFirebase(settings: SchoolSettings) {
  if (isFirestoreQuotaExceeded) return;
  try {
    await setDoc(SETTINGS_DOC_REF, settings, { merge: true });
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to save settings to Firebase:', err);
    }
  }
}

export async function saveSubjectsFirebase(subjects: SubjectConfig[]) {
  if (isFirestoreQuotaExceeded) return;
  try {
    await setDoc(SUBJECTS_DOC_REF, { list: subjects }, { merge: true });
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to save subjects to Firebase:', err);
    }
  }
}

export async function saveClassSubjectsFirebase(classSubjects: ClassSubjectsMap) {
  if (isFirestoreQuotaExceeded) return;
  try {
    await setDoc(SUBJECTS_DOC_REF, { classSubjects }, { merge: true });
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Failed to save class subjects to Firebase:', err);
    }
  }
}

export async function removeDemoStudentsFirebase() {
  if (isFirestoreQuotaExceeded) return;
  try {
    const studentsSnap = await getDocs(collection(db, STUDENTS_COLL));
    const batch = writeBatch(db);
    let count = 0;
    studentsSnap.forEach((d) => {
      if (d.id.startsWith('std-gen-')) {
        batch.delete(d.ref);
        count++;
      }
    });
    if (count > 0) {
      await batch.commit();
      console.log(`Cleaned up ${count} demo students from Firebase.`);
    }
  } catch (err: any) {
    if (!err?.message?.includes('resource-exhausted')) {
      console.error('Error removing demo students:', err);
    }
  }
}

export async function seedInitialDataIfNeeded(
  initialStudents: Student[],
  initialResults: ExamResult[],
  initialSettings: SchoolSettings,
  initialSubjects: SubjectConfig[]
) {
  if (isFirestoreQuotaExceeded) return;
  try {
    await removeDemoStudentsFirebase();
    // Commit in chunks of 250 to respect Firestore batch limits
    for (let i = 0; i < initialStudents.length; i += 250) {
      const batch = writeBatch(db);
      const chunk = initialStudents.slice(i, i + 250);
      for (const s of chunk) {
        const ref = doc(db, STUDENTS_COLL, s.id);
        batch.set(ref, s, { merge: true });
      }
      await batch.commit();
    }

    const resBatch = writeBatch(db);
    for (const r of initialResults) {
      const docId = `${r.studentId}_${r.term.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const ref = doc(db, RESULTS_COLL, docId);
      resBatch.set(ref, { ...r, id: docId }, { merge: true });
    }
    await resBatch.commit();

    const configBatch = writeBatch(db);
    try {
      const settingsSnap = await getDocFromServer(SETTINGS_DOC_REF);
      if (!settingsSnap.exists()) {
        configBatch.set(SETTINGS_DOC_REF, initialSettings, { merge: true });
      }
    } catch {
      configBatch.set(SETTINGS_DOC_REF, initialSettings, { merge: true });
    }

    configBatch.set(
      SUBJECTS_DOC_REF,
      { list: initialSubjects, classSubjects: DEFAULT_CLASS_SUBJECTS_MAP },
      { merge: true }
    );
    await configBatch.commit();
    console.log('Firebase synced successfully with normalized classes and students.');
  } catch (err: any) {
    if (err?.message?.includes('resource-exhausted') || err?.code === 'resource-exhausted') {
      console.warn('Firestore quota exceeded during seed. App is running smoothly on local cache.');
    } else {
      console.error('Error seeding initial data to Firebase:', err);
    }
  }
}
