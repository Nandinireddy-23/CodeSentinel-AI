const { db } = require("../config/firebaseAdmin");

// Save an analysis result for a specific user
const saveAnalysisHistory = async (uid, analysisData) => {
  try {
    const userHistory = db
      .collection("users")
      .doc(uid)
      .collection("analysisHistory");

    const docRef = await userHistory.add({
      ...analysisData,
      createdAt: new Date().toISOString()
    });

    return {
      success: true,
      id: docRef.id,
      message: "Analysis history saved successfully."
    };
  } catch (error) {
    console.error("History save error:", error);

    return {
      success: false,
      message: "Unable to save analysis history."
    };
  }
};

// Retrieve only this user's analysis history
const getAnalysisHistory = async (uid) => {
  try {
    const snapshot = await db
      .collection("users")
      .doc(uid)
      .collection("analysisHistory")
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const history = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    return {
      success: true,
      total: history.length,
      history
    };
  } catch (error) {
    console.error("History retrieval error:", error);

    return {
      success: false,
      message: "Unable to retrieve analysis history."
    };
  }
};

module.exports = {
  saveAnalysisHistory,
  getAnalysisHistory
};