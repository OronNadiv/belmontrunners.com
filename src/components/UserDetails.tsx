import React from 'react'
import { Select, TextField } from './FinalFormMuiAdapters'
import { Field } from 'react-final-form'
import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import {
  ADDRESS1,
  ADDRESS2,
  CITY,
  DISPLAY_NAME,
  GENDER,
  PHONE,
  STATE,
  ZIP
} from '../fields'
import * as PropTypes from 'prop-types'
import { mustBeNumber, required, composeValidators } from '../utilities/formValidators'
import statesData from './states_titlecase.json'

const states: { name: string, abbreviation: string }[] = statesData

function UserDetails({ showDisplayName = false }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
      {showDisplayName && (
        <Field
          label="Full name"
          fullWidth
          name={DISPLAY_NAME}
          component={TextField}
          validate={required}
        />
      )}
      <Field
        label="Address 1"
        fullWidth
        name={ADDRESS1}
        component={TextField}
        validate={required}
      />

      <Field
        label="Address 2"
        fullWidth
        name={ADDRESS2}
        component={TextField}
        format={value => value || ''} // to field
        parse={value => value || null} // to json
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' },
          gap: 2
        }}
      >
        <Field
          label="City"
          fullWidth
          name={CITY}
          component={TextField}
          validate={required}
        />
        <Field
          name={ZIP}
          fullWidth
          component={TextField}
          validate={composeValidators(required, mustBeNumber)}
          label="Zip"
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2
        }}
      >
        <Field
          name={STATE}
          fullWidth
          // @ts-ignore
          component={Select}
          validate={required}
          label="State"
          initialValue="CA"
        >
          {states.map(({ abbreviation, name }, key) => (
            <MenuItem key={key} value={abbreviation}>
              {name}
            </MenuItem>
          ))}
        </Field>
        <Field
          name={GENDER}
          fullWidth
          // @ts-ignore
          component={Select}
          validate={required}
          label="Gender"
        >
          <MenuItem value={'F'}>Female</MenuItem>
          <MenuItem value={'M'}>Male</MenuItem>
          <MenuItem value={'O'}>Other</MenuItem>
        </Field>
      </Box>

      <Field
        name={PHONE}
        fullWidth
        component={TextField}
        validate={required}
        type="tel"
        label="Phone"
        InputLabelProps={{
          shrink: true
        }}
      />
    </Box>
  )
}

UserDetails.propTypes = {
  showDisplayName: PropTypes.bool
}

export default UserDetails
