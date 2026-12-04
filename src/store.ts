import { configureStore } from '@reduxjs/toolkit'
import currentUser from './reducers/currentUser'
import LogRocket from 'logrocket'

export default function createStore(initialState = {}) {
  return configureStore({
    reducer: {
      currentUser,
    },
    preloadedState: initialState as any,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat(
        LogRocket.reduxMiddleware({
          actionSanitizer: (action) => ({ type: action.type }),
          stateSanitizer: (state) => ({
            ...state,
            currentUser: state.currentUser
              ? {
                  isCurrentUserLoading: state.currentUser.isCurrentUserLoading,
                  isCurrentUserLoaded: state.currentUser.isCurrentUserLoaded,
                  hasFirebaseUser: Boolean(state.currentUser.firebaseUser),
                  userDataUpdating: state.currentUser.userDataUpdating
                }
              : undefined
          })
        })
      ),
  })
}
