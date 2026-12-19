import { supabase } from '../../../shared/lib/supabase';
export type Member={id:string;display_name:string;handle:string;bio:string;country:string;skills:string;avatar_path:string|null;avatar_url?:string};
export type DirectMessage={id:string;sender:string;recipient:string;body:string;created_at:string;read_at:string|null;media_path:string|null;media_type:string|null};
export function database(){if(!supabase)throw new Error('Please connect to the internet and sign in.');return supabase;}
export async function withAvatars(rows:Member[]):Promise<Member[]>{
 const paths=rows.map(p=>p.avatar_path).filter((p):p is string=>Boolean(p));
 if(!paths.length)return rows;
 const {data}=await database().storage.from('madadkor-avatars').createSignedUrls(paths,3600);
 const urls=new Map(data?.map(x=>[x.path,x.signedUrl]));
 return rows.map(p=>({...p,avatar_url:p.avatar_path?urls.get(p.avatar_path)??undefined:undefined}));
}
export async function memberById(id:string){const {data,error}=await database().from('madadkor_members').select('*').eq('id',id).maybeSingle();if(error)throw error;return data?(await withAvatars([data]))[0]:null;}
