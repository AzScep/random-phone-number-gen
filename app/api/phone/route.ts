import { type NextRequest } from 'next/server'
import {
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js'
import examples from 'libphonenumber-js/examples.mobile.json'

export const dynamic = 'force-dynamic'

function randomizeTail(digits: string): string {
  const keep = Math.max(3, digits.length - 4)
  const prefix = digits.slice(0, keep)
  let tail = ''
  for (let i = 0; i < digits.length - keep; i++) {
    tail += Math.floor(Math.random() * 10).toString()
  }
  return prefix + tail
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('country')
  const country = (raw ?? 'US').toUpperCase() as CountryCode

  const supported = getCountries()
  if (!supported.includes(country)) {
    return Response.json(
      { error: 'unsupported country', supportedCount: supported.length },
      { status: 400 },
    )
  }

  const template = getExampleNumber(country, examples)
  if (!template) {
    return Response.json(
      { error: 'no example number available for country', country },
      { status: 500 },
    )
  }

  const mutatedNational = randomizeTail(template.nationalNumber)
  const candidate = `+${getCountryCallingCode(country)}${mutatedNational}`

  const parsed = parsePhoneNumberFromString(candidate, country)
  const valid = parsed?.isValid() ?? false

  if (!valid || !parsed) {
    return Response.json({ number: candidate, country, valid: false })
  }

  return Response.json({
    number: parsed.number,
    country,
    valid: true,
    type: parsed.getType() ?? null,
    nationalNumber: parsed.nationalNumber,
    formatted: {
      e164: parsed.format('E.164'),
      international: parsed.formatInternational(),
      national: parsed.formatNational(),
    },
  })
}
