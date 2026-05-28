import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyCX5Wg_CZNQCIGm7MekLYBSYDK_VejW8iE",
  authDomain: "shining-memories-3c8ba.firebaseapp.com",
  projectId: "shining-memories-3c8ba",
  storageBucket: "shining-memories-3c8ba.firebasestorage.app",
  messagingSenderId: "560487919963",
  appId: "1:560487919963:web:f47eb97e8d73ea35bd2a7e"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()

export const ALLOWED_EMAILS = [
  'sergio.ramirez.alvarez@gmail.com',
  'melisa.ramirez.garcia@gmail.com',
]

export const COLLECTIONS = {
  productos: 'productos',
  ceras: 'ceras',
  fragancias: 'fragancias',
  envases: 'envases',
  moldes: 'moldes',
  costosFijos: 'costosFijos',
}
