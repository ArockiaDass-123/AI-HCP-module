import { createSlice } from '@reduxjs/toolkit';

const emptyForm = {
  hcp_name_snapshot: '',
  interaction_type: 'Meeting',
  topic: '',
  notes: '',
  attendees: '',
  outcomes: '',
  follow_up_actions: '',
  sentiment: 'Neutral',
};

const initialState = {
  formData: { ...emptyForm },
  history: [],
  selectedInteraction: null, // used for edit mode
};

export const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    updateForm: (state, action) => {
      state.formData = { ...state.formData, ...action.payload };
    },
    resetForm: (state) => {
      state.formData = { ...emptyForm };
      state.selectedInteraction = null;
    },
    setHistory: (state, action) => {
      state.history = action.payload;
    },
    setSelectedInteraction: (state, action) => {
      state.selectedInteraction = action.payload;
      if (action.payload) {
        // Populate form with selected interaction data for editing
        state.formData = {
          hcp_name_snapshot: action.payload.hcp_name_snapshot || '',
          interaction_type: action.payload.interaction_type || 'Meeting',
          topic: action.payload.topic || '',
          notes: action.payload.notes || '',
          attendees: action.payload.attendees || '',
          outcomes: action.payload.outcomes || '',
          follow_up_actions: action.payload.follow_up_actions || '',
          sentiment: action.payload.sentiment || 'Neutral',
        };
      }
    },
  },
});

export const { updateForm, resetForm, setHistory, setSelectedInteraction } =
  interactionSlice.actions;

export default interactionSlice.reducer;
