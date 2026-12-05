import { useState } from 'react';
import events from '../../data/key-events.json';
import './year-calendar.css';

const months = Array.from({length:12}, (_, i) => new Date(2000,i).toLocaleString('en-GB',{month:'long'}));
const keyEvents: Record<string,{title:string;note:string}> = events;

export function YearCalendar({today,onDayClick}:{today:Date;onDayClick?:(date:string)=>void}) {
  const year = today.getFullYear();
  const current = today.getMonth();
  const [month, selectMonth] = useState(current);
  const count = (m:number) => new Date(year,m+1,0).getDate();
  const offset = (new Date(year,month,1).getDay()+6)%7;
  const elapsed = (Date.UTC(year,current,today.getDate())-Date.UTC(year,0,1))/86400000+1;
  const total = (Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  const percent = (100*elapsed/total).toFixed(1);
  return <section id="dashboard-year-matrix" className="year-calendar" aria-label="Year progress">
    <header><div><span className="section-kicker">{year} calendar</span><h2>Year progress</h2></div><div className="year-readout"><strong>{percent}%</strong><span>{total-elapsed} days left</span></div></header>
    <div className="calendar-layout"><div className="month-picker" aria-label="Choose month">{months.map((name,i)=><button key={name} aria-label={name} aria-pressed={month===i} onClick={()=>selectMonth(i)}>
      {name.slice(0,3)}<span aria-hidden="true"><i style={{width:(i<current?100:i===current?100*today.getDate()/count(i):0)+'%'}}/></span>
    </button>)}</div>
    <div className="month-page"><div className="month-heading"><h3 aria-live="polite">{months[month]}</h3><button onClick={()=>selectMonth(current)}>This month</button></div>
    <div className="month-days">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><small key={day}>{day}</small>)}
    {Array.from({length:count(month)},(_,i)=>{
      const day=i+1;
      const iso=[year,String(month+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
      const event=keyEvents[iso];
      const isToday=month===current && day===today.getDate();
      return <button key={iso} style={i===0?{gridColumnStart:offset+1}:undefined} aria-current={isToday?'date':undefined} title={event?.title || iso} aria-label={'Open Daily Log for '+day+' '+months[month]+' '+year+(event?', '+event.title:'')} onClick={()=>onDayClick?.(iso)}>{day}{event && <i/>}</button>
    })}</div>
    <footer><span><i/>Key event</span><span>Select a day to open its log</span></footer></div></div>
  </section>;
}
