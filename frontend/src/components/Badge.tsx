const COLOUR_MAP: Record<string, string> = {
  // soil_source
  farmer_provided:                  'badge-green',
  farmer_manual:                    'badge-green',
  demo_example:                     'badge-purple',
  sensor_live:                      'badge-blue',
  simulated:                        'badge-purple',
  district_soil_index_aggregate:    'badge-amber',
  district_aggregate:               'badge-slate',
  unverified_fallback:              'badge-amber',
  // confidence_grade
  FARM_SPECIFIC_MEASUREMENT:        'badge-green',
  FARMER_MANUAL_INPUT:              'badge-green',
  DEMO_EXAMPLE_ILLUSTRATIVE:        'badge-purple',
  CALIBRATED_SENSOR_READING:        'badge-blue',
  UNCALIBRATED_SENSOR_READING:      'badge-amber',
  DISTRICT_AGGREGATE:               'badge-slate',
  UNVERIFIED_WITHOUT_SOIL_CARD:     'badge-amber',
  SIMULATED_TEST_DATA:              'badge-purple',
  EXPERIMENTAL_OPTICAL_SENSOR:      'badge-amber',
  // dosage_basis
  soil_test_adjusted:               'badge-green',
  standard_blanket_recommendation:  'badge-amber',
  // risk
  'Low Risk':                       'badge-green',
  'Moderate Risk':                  'badge-amber',
  'High Risk':                      'badge-red',
  'High Risk (LOSS)':               'badge-red',
  Low:                              'badge-green',
  Medium:                           'badge-amber',
  High:                             'badge-red',
}

interface Props {
  value: string
  prefix?: string
}

export default function Badge({ value, prefix }: Props) {
  const cls = COLOUR_MAP[value] ?? 'badge-slate'
  return (
    <span className={`badge ${cls}`}>
      {prefix && <span style={{ opacity: 0.75, marginRight: '0.25rem' }}>{prefix}:</span>}
      {value.replace(/_/g, ' ')}
    </span>
  )
}
