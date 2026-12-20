import { forwardRef, useState, type ComponentRef } from 'react';
import { Platform, TextInput, type TextInputProps } from 'react-native';
import { useColors } from '../lib/theme';

/** Shared input surface; keeps native keyboard, autofill and accessibility behavior. */
const Input=forwardRef<ComponentRef<typeof TextInput>,TextInputProps & {variant?:'field'|'composer'}>(function Input({style,onFocus,onBlur,variant='field',...props},ref){
 const C=useColors();const [focused,setFocused]=useState(false);
 const composer=variant==='composer';
 return <TextInput {...props} ref={ref} selectionColor={C.violet} placeholderTextColor={C.muted}
  onFocus={event=>{setFocused(true);onFocus?.(event)}} onBlur={event=>{setFocused(false);onBlur?.(event)}}
  style={[style,{
   color:C.ink,fontFamily:'PlusJakartaSans_400Regular',fontSize:16,
   height:composer&&!props.multiline?44:undefined,
    minHeight:composer?44:56,borderRadius:composer?14:16,
    paddingHorizontal:composer?13:17,paddingVertical:composer?(props.multiline?8:0):props.multiline?15:12,
    backgroundColor:focused?C.violetLight:C.paper,
    borderWidth:composer?0:1.2,borderColor:focused?C.violet:C.clayShadow,
   textAlignVertical:props.multiline?'top':'center',
   flexShrink:composer?1:undefined,
   opacity:props.editable===false?.6:1,
   ...(Platform.OS==='web'
    ?{outlineStyle:'none' as never,boxShadow:focused?`inset 3px 3px 7px ${C.clayShadow}, inset -3px -3px 7px ${C.clayHighlight}, 0 0 0 2px ${C.violetLight}`:`inset 4px 4px 8px ${C.clayShadow}, inset -4px -4px 8px ${C.clayHighlight}`}
    :{shadowColor:C.clayShadow,shadowOpacity:composer?0:.14,shadowRadius:8,shadowOffset:{width:3,height:3},elevation:composer?0:1}),
  }]}/>;
});
export default Input;
