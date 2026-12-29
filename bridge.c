#include "mp7_internal.h"
const uint16_t mp7_shared_percussion_notes[MP7_PATTERN_HALF_STEPS]={0};
const struct mp7_factory_rhythm mp7_factory_rhythms[20]={0};
static pops_context c;
static struct pops_user_pattern slot;
static struct pops_pattern_view view;
static int16_t audio[8192];
#define API(f) __attribute__((export_name(#f)))
API(init) void init(int rate){c=pops_create_context(rate);pops_set_pattern_source(c,POPS_PATTERN_SOURCE_USER);}
API(buffer) void *buffer(void){return slot.notes;}
API(load) void load(int i,int sig){slot.timesig=sig;pops_set_user_pattern(c,i,&slot);}
API(selectBeat) int selectBeat(int bank,int buttons,int running){
 pops_get_selection_pattern(c,bank,buttons,&view);
 if(running)pops_select_rhythm(c,bank,buttons);else pops_stop_rhythms(c);
 return view.compound?6:8;
}
API(note) int note(int i){return view.enable>>i&1?view.notes[i]:-1;}
API(enabled) int enabled(int sig,int i){return pops_timesig_enable_mask(sig)>>i&1;}
API(head) int head(void){struct pops_panel_state p;pops_get_panel_state(c,&p);return p.column;}
API(panel) void panel(int tempo,int volume,int balance,int accent){
 pops_set_tempo(c,tempo,0);pops_set_volume(c,volume);pops_set_balance(c,balance);pops_set_accent_gain(c,accent);}
API(voice) void voice(int i,int gain,int pan,int tune,int decay,int cutoff,int hp,int send){
 pops_set_instr_gain(c,i,gain);pops_set_instr_pan(c,i,pan);pops_set_instr_tune(c,i,tune);
 if(decay)pops_set_instr_decay(c,i,decay);
 if(cutoff)pops_set_instr_cutoff(c,i,cutoff);
 if(hp)pops_set_instr_highpass(c,i,hp);
 pops_set_instr_fx_send(c,i,send);}
API(hit) void hit(int i,int v){pops_trigger(c,i,v);}
API(tick) void tick(void){pops_next_step(c);}
API(render) void *render(int n){pops_process(c,audio,n);return audio;}
