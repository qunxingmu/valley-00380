// Hotel nights use civil dates. UTC only supplies a stable integer day index.
export const ordinal = date => Date.parse(date + 'T00:00:00Z') / 86400000
export const iso = day => new Date(day * 86400000).toISOString().slice(0, 10)
export const shift = (day, step) => iso(ordinal(day) + step)
export const weekday = day => (ordinal(day) + 3) % 7
export const money = cents => cents == null ? '—' : '¥' +
  (cents / 100).toLocaleString('en-US', {minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2})
export const md = day => day ? Number(day.slice(5,7)) + '月' + Number(day.slice(8)) + '日' : '待选择'

export class Stay {
  constructor({calendar, rooms, nights, events}) {
    this.config = calendar
    this.types = rooms
    this.inventory = structuredClone(nights)
    this.events = events
    const {start,end,room,guests,rooms:count,version} = calendar
    this.p = {start,end,room,guests,rooms:count}
    this.version = version
    this.applied = []
    this.queued = ''
    this.phase = 'editing'
  }

  get type() { return this.types.find(r => r.id === this.p.room) }
  get stock() { return this.inventory[this.p.room] }

  pick(day) {
    const p = this.p
    if (day === this.config.lastCheckout && !p.start) return false
    if (day === this.config.lastCheckout || (p.start && !p.end && day > p.start)) {
      p.end = day
    } else {
      p.start = day
      p.end = null
    }
    this.phase = 'editing'
    return true
  }

  quote() {
    const {start,end,rooms,guests} = this.p
    const lines = []
    let total = null, min = null
    if (start && end) {
      total = 0
      for (let i=ordinal(start); i<ordinal(end); i++) {
        const date = iso(i)
        const [cents, left] = this.stock[date]
        const amount = cents * rooms
        lines.push({date, cents, left, amount})
        total += amount
        min = min == null ? left : Math.min(min,left)
      }
    }
    const blocked = lines.filter(line => line.left < rooms).map(line => line.date)
    const over = guests > rooms * this.type.capacity
    return {lines, total, min, blocked, over, canBook: !!lines.length && !over && !blocked.length}
  }

  confirm() {
    if (!this.quote().canBook || this.phase === 'booked') return
    // Commit the pending front desk update only at the live re-read boundary.
    const seen = this.version
    const e = this.events.find(e => e.id === this.queued)
    if (e) {
      const row = this.inventory[e.room][e.date]
      if ('left' in e) row[1] = e.left
      if ('cents' in e) row[0] = e.cents
      this.applied.push(e.id)
      this.queued = ''
      this.version++
    }
    this.phase = seen === this.version ? 'booked' : 'changed'
  }

  snapshot() {
    return {...this.p, ...this.quote(), version:this.version, applied:[...this.applied],
            queued:this.queued, phase:this.phase}
  }
}
