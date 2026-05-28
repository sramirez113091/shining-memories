import { collection, doc, getDocs, setDoc, deleteDoc, getDoc, writeBatch } from 'firebase/firestore'
import { db, COLLECTIONS } from '../firebase'

export async function fbLoadCollection(name, defaults) {
  try {
    const snapshot = await getDocs(collection(db, name))
    if (snapshot.empty) {
      const batch = writeBatch(db)
      defaults.forEach(item => {
        const ref = doc(db, name, String(item.id))
        batch.set(ref, item)
      })
      await batch.commit()
      return [...defaults]
    }
    return snapshot.docs.map(d => d.data())
  } catch (e) {
    console.error('Error loading ' + name, e)
    return [...defaults]
  }
}

export async function fbLoadSettings(defaults) {
  try {
    const d = await getDoc(doc(db, COLLECTIONS.costosFijos, 'config'))
    if (!d.exists()) {
      await setDoc(doc(db, COLLECTIONS.costosFijos, 'config'), defaults)
      return { ...defaults }
    }
    return d.data()
  } catch (e) {
    console.error('Error loading settings', e)
    return { ...defaults }
  }
}

export async function fbSaveItem(col, item) {
  try {
    await setDoc(doc(db, col, String(item.id)), item)
  } catch (e) { console.error('Error saving', e) }
}

export async function fbDeleteItem(col, id) {
  try {
    await deleteDoc(doc(db, col, String(id)))
  } catch (e) { console.error('Error deleting', e) }
}

export async function fbSaveSettings(data) {
  try {
    await setDoc(doc(db, COLLECTIONS.costosFijos, 'config'), data)
  } catch (e) { console.error('Error saving settings', e) }
}

export async function fbResetAll() {
  const cols = [COLLECTIONS.productos, COLLECTIONS.ceras, COLLECTIONS.fragancias, COLLECTIONS.envases, COLLECTIONS.moldes]
  for (const col of cols) {
    const snapshot = await getDocs(collection(db, col))
    const batch = writeBatch(db)
    snapshot.docs.forEach(d => batch.delete(d.ref))
    await batch.commit()
  }
}
