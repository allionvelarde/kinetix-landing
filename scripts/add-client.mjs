// Creates a client login, and the client's account if it is new.
//   npm run client:add -- --email owner@clinic.com --business "Bright Dental"
//   npm run client:add -- --email staff@clinic.com --tenant <existing tenant id>
import { parseArgs } from 'node:util';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

function fail(message) {
  console.error(message);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    business: { type: 'string' },
    tenant: { type: 'string' },
    timezone: { type: 'string', default: 'Asia/Manila' },
  },
});

if (!values.email || Boolean(values.business) === Boolean(values.tenant)) {
  fail('Usage: npm run client:add -- --email <email> (--business "<name>" | --tenant <id>) [--timezone Asia/Manila]');
}
try {
  new Intl.DateTimeFormat('en-US', { timeZone: values.timezone });
} catch {
  fail(`Unknown time zone: ${values.timezone}`);
}

const {
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId,
  FIREBASE_CLIENT_EMAIL: clientEmail,
  FIREBASE_PRIVATE_KEY: rawKey,
  FIRESTORE_EMULATOR_HOST,
  FIREBASE_AUTH_EMULATOR_HOST,
} = process.env;
const emulated = FIRESTORE_EMULATOR_HOST && FIREBASE_AUTH_EMULATOR_HOST;
if (!projectId || (!emulated && (!clientEmail || !rawKey))) {
  fail('Fill in the Firebase values in .env.local first. See .env.example.');
}

initializeApp(
  emulated
    ? { projectId }
    : { credential: cert({ projectId, clientEmail, privateKey: rawKey.replace(/\\n/g, '\n') }) },
);
const auth = getAuth();
const db = getFirestore();

const user = await auth.getUserByEmail(values.email).catch((error) => {
  if (error.code === 'auth/user-not-found') return null;
  throw error;
});

// Moving a login between clients would expose one client's data to another.
if (user && (await db.collection('users').doc(user.uid).get()).exists) {
  fail(`${values.email} already belongs to a client. Nothing was changed.`);
}
if (values.tenant && !(await db.collection('tenants').doc(values.tenant).get()).exists) {
  fail(`No client with id ${values.tenant}. Nothing was changed.`);
}

const uid = user?.uid ?? (await auth.createUser({ email: values.email })).uid;
const tenant = values.tenant
  ? db.collection('tenants').doc(values.tenant)
  : db.collection('tenants').doc();

const batch = db.batch();
if (values.business) {
  batch.create(tenant, {
    name: values.business,
    timeZone: values.timezone,
    createdAt: FieldValue.serverTimestamp(),
  });
}
batch.create(db.collection('users').doc(uid), {
  tenantId: tenant.id,
  active: true,
  createdAt: FieldValue.serverTimestamp(),
});
await batch.commit();

console.log(`Client id: ${tenant.id}`);
console.log(`Send ${values.email} this link to set a password:`);
console.log(await auth.generatePasswordResetLink(values.email));
