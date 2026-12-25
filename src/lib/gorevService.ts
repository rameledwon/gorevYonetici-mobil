import {supabase} from "./supabase";
import type {Gorev,GorevSatiri,Oncelik} from "../types/gorev";

function satirdanGoreve(satir:GorevSatiri):Gorev{
    const {son_tarih,...kalanAlanlar}=satir;
    return {...kalanAlanlar,sonTarih:son_tarih};
}



export async function gorevleriGetir():Promise<Gorev[]>{
    const {data,error}=await supabase 
    .from("gorevler")
    .select("*")
    .order("created_at",{ascending:false});

    if(error) throw error;
    
    const satirlar =(data??[]) as GorevSatiri[]; 
    return satirlar.map((satir)=>satirdanGoreve(satir));
}


export type yeniGorevVerisi =Omit<
Gorev,"id"|"completed"|"created_at"|"comleted_at">;

export async function gorevEkle(yeni:yeniGorevVerisi):Promise<Gorev>{
const {sonTarih,...kalanAlanlar}=yeni;

const {data,error} =await supabase
.from("gorevler")
.insert({
    ...kalanAlanlar,
    son_tarih:sonTarih,
    completed_at:null,
    completed:false
})
.select()
.single();

if (error)  throw error;

return satirdanGoreve(data as GorevSatiri)
}



export async function gorevGetir(id:number):Promise<Gorev>{
    const{data,error}= await supabase 
.from("gorevler")
.select("*")
.eq("id",id)
.single();

if (error) throw error;

return  satirdanGoreve (data as GorevSatiri);
}



export async function gorevSil(id:number):Promise<void>{
    const {error} =await supabase 
    .from("gorevler")
    .delete()
    .eq("id",id);

    if(error) throw error;
}
    

export type GorevGuncelleVerisi =Partial<Omit<Gorev,"id"|"created_at">>;

export async function gorevGuncelle(id:number,guncel:GorevGuncelleVerisi):Promise<Gorev>{
    const {sonTarih,...kalanAlanlar}=guncel;
    const dbVerisi: Partial<GorevSatiri>={...kalanAlanlar};

    if(sonTarih!==undefined){
        dbVerisi.son_tarih=sonTarih
    }
    const {data,error} = await supabase
    .from("gorevler")
    .update(dbVerisi)
    .eq("id",id)
    .select()
    .single();

    if(error) throw error;

    return satirdanGoreve(data as GorevSatiri);

}

