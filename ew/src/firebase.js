import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBsF3CliXltxg0z7ad5XbT0Iwa7tA41T7k",
  authDomain: "calendario-sf-25a30.firebaseapp.com",
  projectId: "calendario-sf-25a30",
  storageBucket: "calendario-sf-25a30.firebasestorage.app",
  messagingSenderId: "395777524791",
  appId: "1:395777524791:web:3eab86e622dfda8f3aebb2",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
