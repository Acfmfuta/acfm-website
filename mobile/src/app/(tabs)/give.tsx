import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import { Btn, Card, Eyebrow, Icon, Row, Screen, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { useStore } from '@/lib/store';

const AREAS = ['Student outreach', 'Building project', 'Media', 'Welfare'];

export default function GiveScreen() {
  const { data } = useStore();
  const [tab, setTab] = useState<'give' | 'partner'>('give');
  const [copied, setCopied] = useState('');
  const [areas, setAreas] = useState<string[]>([AREAS[0]]);
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const s = data?.settings;
  const accounts = (s?.accounts ?? []).filter((a) => a.scope !== 'programme');
  const wa = s?.whatsapp || '2349022031420';

  const copy = async (id: string, number: string) => {
    await Clipboard.setStringAsync(number);
    setCopied(id);
    setTimeout(() => setCopied((c) => (c === id ? '' : c)), 2500);
  };
  const pledge = () => {
    const msg = `Hello ACFM FUTA, I would like to partner with the church.\nName: ${name || '-'}\nAreas: ${areas.join(', ') || '-'}\nMonthly pledge: ₦${amount || '-'}`;
    Linking.openURL(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`);
  };
  const tabStyle = (on: boolean) => ({ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: on ? C.sky : 'transparent' });

  return (
    <Screen>
      <T variant="h1">Give</T>
      <View style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 16, padding: 4 }}>
        <Pressable style={tabStyle(tab === 'give')} onPress={() => setTab('give')} accessibilityRole="tab" accessibilityState={{ selected: tab === 'give' }}>
          <T style={{ fontFamily: F.bodyB, color: tab === 'give' ? C.bg : C.soft }}>Give</T>
        </Pressable>
        <Pressable style={tabStyle(tab === 'partner')} onPress={() => setTab('partner')} accessibilityRole="tab" accessibilityState={{ selected: tab === 'partner' }}>
          <T style={{ fontFamily: F.bodyB, color: tab === 'partner' ? C.bg : C.soft }}>Become a partner</T>
        </Pressable>
      </View>

      {tab === 'give' ? (
        <>
          <T variant="small">Transfer to a church account below. Put the purpose in your narration, e.g. OFFERING, TITHE or SEED OF FAITH.</T>
          {accounts.map((a) => (
            <Card key={a.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Eyebrow color={a.id.startsWith('building') ? C.gold : C.sky2}>{a.label}</Eyebrow>
                <T variant="label">{a.bank}{a.currency !== 'NGN' ? ` · ${a.currency}` : ''}</T>
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T selectable style={{ fontFamily: F.display, fontSize: 26, letterSpacing: 1 }}>{a.number}</T>
                  <T variant="small" style={{ color: C.soft }}>{a.name}</T>
                </View>
                <Btn label={copied === a.id ? 'Copied' : 'Copy'} kind={copied === a.id ? 'done' : 'light'} a11y={`Copy account number ${a.number}`} onPress={() => copy(a.id, a.number)} />
              </Row>
              {a.note ? <T variant="small">{a.note}</T> : null}
            </Card>
          ))}
          {s?.antiScam ? (
            <Row style={{ backgroundColor: 'rgba(246,185,59,0.1)', borderWidth: 1, borderColor: 'rgba(246,185,59,0.3)', borderRadius: 18, padding: 14, alignItems: 'flex-start' }}>
              <Icon name="warning-outline" size={22} color={C.gold} />
              <T variant="small" style={{ color: '#f3dca8', flex: 1 }}>{s.antiScam}</T>
            </Row>
          ) : null}
        </>
      ) : (
        <>
          <Card>
            <T variant="h2">{s?.partnership?.title || 'Become a partner'}</T>
            <T style={{ color: C.soft }}>{s?.partnership?.text}</T>
          </Card>
          <T variant="h3">I would like to support</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {AREAS.map((x) => {
              const on = areas.includes(x);
              return (
                <Pressable key={x} onPress={() => setAreas(on ? areas.filter((y) => y !== x) : [...areas, x])} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                  style={{ width: '48.5%', minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.sky : C.line, backgroundColor: on ? 'rgba(43,179,243,0.16)' : C.card }}>
                  <T style={{ fontFamily: F.bodyB, color: on ? C.sky2 : C.text }}>{x}</T>
                </Pressable>
              );
            })}
          </View>
          <View style={{ gap: 6 }}>
            <T variant="h3" nativeID="nameLabel">Your name</T>
            <TextInput accessibilityLabelledBy="nameLabel" value={name} onChangeText={setName} placeholder="e.g. Bro Tunde" placeholderTextColor={C.dim}
              style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, color: C.text, paddingHorizontal: 14, fontFamily: F.bodyM, fontSize: 16 }} />
          </View>
          <View style={{ gap: 6 }}>
            <T variant="h3" nativeID="amountLabel">Monthly pledge (₦)</T>
            <TextInput accessibilityLabelledBy="amountLabel" value={amount} onChangeText={(t) => setAmount(t.replace(/[^\d,]/g, ''))} keyboardType="number-pad" placeholder="e.g. 5,000" placeholderTextColor={C.dim}
              style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, color: C.text, paddingHorizontal: 14, fontFamily: F.bodyM, fontSize: 16 }} />
          </View>
          <Btn label="Send my pledge on WhatsApp" icon="logo-whatsapp" onPress={pledge} />
          <Btn label="Call the church hotline" kind="ghost" icon="call-outline" onPress={() => Linking.openURL(`tel:${(s?.hotline || s?.phone || '+2349022031420').replace(/\s/g, '')}`)} />
        </>
      )}
    </Screen>
  );
}
