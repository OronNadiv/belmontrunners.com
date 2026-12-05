import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { https } from "firebase-functions/v1";
import { User } from "./User";
import { UserRecord } from "firebase-admin/auth";

const moment = require("moment");

const FreeMembership = (admin: App) => {
  const firestore = getAdminFirestore(admin);

  return async (user: UserRecord) => {
    const { uid } = user;
    const userDataRef = firestore.doc(`users/${uid}`);

    const userDoc = await userDataRef.get();
    if (!userDoc.data()) {
      throw new https.HttpsError(
        "internal",
        "Something went wrong..."
      );
    }
    const userDataJS: User = userDoc.data() as User;

    userDataJS.notInterestedInBecomingAMember = false;
    userDataJS.membershipExpiresAt = moment("07-01-2021", "MM-DD-YYYY").utc().format();
    await userDataRef.set({
      notInterestedInBecomingAMember: userDataJS.notInterestedInBecomingAMember,
      membershipExpiresAt: userDataJS.membershipExpiresAt
    }, { merge: true });
  };
}

export default FreeMembership
