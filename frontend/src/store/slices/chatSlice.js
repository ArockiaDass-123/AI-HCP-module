import { createSlice } from '@reduxjs/toolkit';

const welcomeMessage = {
  sender: 'bot',
  text: "👋 Hello! I'm **PharmAI**, your CRM assistant.\n\nTell me about your HCP visit naturally. For example:\n\n*\"Just met Dr. Patel about OncoBoost. She was very excited by the Phase III data and wants to prescribe it. Please follow up to send her the trial PDF.\"*\n\nI'll extract the details and log it for you automatically.",
  toolUsed: null,
  extractedData: null,
};

const initialState = {
  messages: [welcomeMessage],
  isLoading: false,
};

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    clearMessages: (state) => {
      state.messages = [welcomeMessage];
    },
  },
});

export const { addMessage, setLoading, clearMessages } = chatSlice.actions;

export default chatSlice.reducer;
