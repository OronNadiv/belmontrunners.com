import GenerateICal from '../src/generateICal'

describe('GenerateICal', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('parses CSV events, skips invalid rows, formats members-only and description links, and returns iCal output', async () => {
    const csvText = [
      'year,month,day,hour,minute,subject,what,where,is-members-only-event,facebook-event-id,google-map-id,image-url',
      '2027,5,10,8,30,Saturday Track,Intervals at track,Carlmont High,TRUE,fb123,map456,  https://example.com/run.jpg  ',
      '2027,5,3,7,0,Sunday Long Run,Easy pace,Twin Pines,FALSE,,,   ',
      ',5,1,8,0,Missing Year,Skipped,Nowhere,FALSE,,,',
      '2027,invalid,1,8,0,Invalid Date,Skipped,Nowhere,FALSE,,,'
    ].join('\n')

    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: jest.fn().mockResolvedValueOnce(csvText)
    } as any)

    const output = await GenerateICal()()
    const unfolded = output.replace(/\r\n /g, '')

    expect(unfolded).toContain('BEGIN:VCALENDAR')
    expect(unfolded).toContain('SUMMARY:[MEMBERS ONLY] Saturday Track')
    expect(unfolded).toContain('LOCATION:Carlmont High')
    expect(unfolded).toContain('https://www.facebook.com/events/fb123')
    expect(unfolded).toContain('https://maps.app.goo.gl/map456')
    expect(unfolded).toContain('Image: https://example.com/run.jpg')
    expect(unfolded).toContain('SUMMARY:Sunday Long Run')
    expect(unfolded).not.toContain('Missing Year')
    expect(unfolded).not.toContain('Invalid Date')
    expect(unfolded.indexOf('Sunday Long Run')).toBeLessThan(unfolded.indexOf('Saturday Track'))
  })

  it('throws and logs when spreadsheet fetch fails', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500
    } as any)

    await expect(GenerateICal()()).rejects.toThrow('Failed to fetch events spreadsheet: HTTP 500')
    expect(console.error).toHaveBeenCalled()
  })
})
