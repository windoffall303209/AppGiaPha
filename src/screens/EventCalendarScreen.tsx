import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { EventCard } from '../components/EventCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { FamilyEvent } from '../types';
import { buildCalendarDays, dateKey, occursOnDate } from '../utils/calendar';

interface EventCalendarScreenProps { onBack: () => void; onOpenEvent: (event: FamilyEvent) => void; }
const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function EventCalendarScreen({ onBack, onOpenEvent }: EventCalendarScreenProps) {
  const { events } = useApp();
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState(() => new Date());
  const days = useMemo(() => buildCalendarDays(month), [month]);
  const selectedEvents = events.filter((event) => occursOnDate(event, selected));
  const moveMonth = (offset: number) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  return <View style={styles.container}><ScreenHeader onBack={onBack} title="Lịch gia tộc" /><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.monthNav}><Pressable onPress={() => moveMonth(-1)}><Ionicons color={colors.brand} name="chevron-back" size={26} /></Pressable><View><AppText style={styles.monthTitle} variant="heading2">Tháng {month.getMonth() + 1}, {month.getFullYear()}</AppText><AppText color={colors.textSecondary} style={styles.center} variant="caption">Số nhỏ là ngày âm lịch</AppText></View><Pressable onPress={() => moveMonth(1)}><Ionicons color={colors.brand} name="chevron-forward" size={26} /></Pressable></View>
    <View style={styles.calendar}><View style={styles.weekdays}>{weekdays.map((day) => <AppText color={colors.textSecondary} key={day} style={styles.weekday} variant="caption">{day}</AppText>)}</View><View style={styles.days}>{days.map(({ date, currentMonth, lunar }) => { const hasEvents = events.some((event) => occursOnDate(event, date)); const active = dateKey(date) === dateKey(selected); const today = dateKey(date) === dateKey(new Date()); return <Pressable key={dateKey(date)} onPress={() => setSelected(date)} style={[styles.day, active && styles.activeDay, today && !active && styles.todayDay]}><AppText color={active ? colors.inverse : currentMonth ? colors.text : colors.textSecondary} variant="caption">{date.getDate()}</AppText><AppText color={active ? colors.goldSoft : colors.textSecondary} style={styles.lunar} variant="caption">{lunar}</AppText>{hasEvents ? <View style={[styles.dot, active && styles.activeDot]} /> : null}</Pressable>; })}</View></View>
    <View style={styles.selectedHeader}><AppText variant="heading2">Ngày {selected.toLocaleDateString('vi-VN')}</AppText><AppText color={colors.textSecondary} variant="caption">{selectedEvents.length} sự kiện</AppText></View>
    {selectedEvents.length ? selectedEvents.map((event) => <EventCard event={event} key={event.id} onPress={() => onOpenEvent(event)} />) : <View style={styles.empty}><Ionicons color={colors.gold} name="calendar-outline" size={32} /><AppText color={colors.textSecondary}>Không có sự kiện trong ngày này.</AppText></View>}
  </ScrollView></View>;
}

const styles = StyleSheet.create({ container: { backgroundColor: colors.canvas, flex: 1 }, content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxxl }, monthNav: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, monthTitle: { textAlign: 'center' }, center: { textAlign: 'center' }, calendar: { backgroundColor: colors.raised, borderRadius: radii.lg, padding: spacing.sm }, weekdays: { flexDirection: 'row' }, weekday: { flex: 1, paddingBottom: spacing.sm, textAlign: 'center' }, days: { flexDirection: 'row', flexWrap: 'wrap' }, day: { alignItems: 'center', aspectRatio: 0.86, borderRadius: radii.sm, justifyContent: 'center', position: 'relative', width: '14.2857%' }, activeDay: { backgroundColor: colors.brand }, todayDay: { borderColor: colors.gold, borderWidth: 1 }, lunar: { fontSize: 9 }, dot: { backgroundColor: colors.brand, borderRadius: 3, bottom: 3, height: 5, position: 'absolute', width: 5 }, activeDot: { backgroundColor: colors.goldSoft }, selectedHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, empty: { alignItems: 'center', backgroundColor: colors.raised, borderRadius: radii.lg, gap: spacing.sm, padding: spacing.xl } });
