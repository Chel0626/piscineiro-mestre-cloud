// app/api/cleanup/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        // 1. Coloque os buckets que você quer fazer a faxina
        const BUCKETS_PARA_LIMPAR = ['pool-photos']; 
        
        // 2. Calcula a data limite (15 dias atrás)
        const quinzeDiasAtras = new Date();
        quinzeDiasAtras.setDate(quinzeDiasAtras.getDate() - 15);

        let totalDeletado = 0;
        let arquivosDeletados: string[] = [];

        // 3. Função inteligente (recursiva) que entra nas pastas para achar os arquivos
        async function buscarArquivosVelhos(bucket: string, path: string = ''): Promise<string[]> {
            let arquivosAntigos: string[] = [];
            
            const { data, error } = await supabaseAdmin.storage.from(bucket).list(path);
            if (error || !data) return [];

            for (const item of data) {
                // Monta o caminho completo (ex: pasta1/pasta2/foto.jpg)
                const itemPath = path ? `${path}/${item.name}` : item.name;
                
                // No Supabase, se não tem ID, é uma pasta. Se tem, é um arquivo.
                if (!item.id) {
                    // É uma pasta! A função chama ela mesma para entrar lá dentro
                    const arquivosDaSubpasta = await buscarArquivosVelhos(bucket, itemPath);
                    arquivosAntigos = [...arquivosAntigos, ...arquivosDaSubpasta];
                } else {
                    // É um arquivo! Vamos checar a idade dele
                    if (new Date(item.created_at) < quinzeDiasAtras) {
                        arquivosAntigos.push(itemPath);
                    }
                }
            }
            return arquivosAntigos;
        }

        // 4. Executa a varredura e deleção para cada bucket
        for (const bucket of BUCKETS_PARA_LIMPAR) {
            const arquivosParaDeletar = await buscarArquivosVelhos(bucket);

            if (arquivosParaDeletar.length > 0) {
                // O Supabase tem um limite de deletar 100 arquivos por vez, 
                // vamos fazer em lotes se necessário.
                for (let i = 0; i < arquivosParaDeletar.length; i += 100) {
                    const lote = arquivosParaDeletar.slice(i, i + 100);
                    const { error: deleteError } = await supabaseAdmin.storage.from(bucket).remove(lote);
                    if (deleteError) throw deleteError;
                }
                
                totalDeletado += arquivosParaDeletar.length;
                arquivosDeletados = [...arquivosDeletados, ...arquivosParaDeletar];
            }
        }

        if (totalDeletado === 0) {
            return NextResponse.json({ message: 'Nenhuma imagem com mais de 15 dias encontrada nas pastas.' });
        }

        return NextResponse.json({ 
            success: true, 
            message: `Faxina concluída! ${totalDeletado} imagens antigas foram deletadas.`,
            deleted: arquivosDeletados
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}