param(
    [string]$KatalogGry = "",
    [switch]$Przywroc,
    [switch]$BezPauzy,
    [switch]$BezPytan
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$csSource = @'
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;

public static class MiniJson
{
    public static object Parse(string json)
    {
        if (json == null) throw new ArgumentNullException("json");
        int idx = 0;
        SkipWhitespace(json, ref idx);
        object val = ParseValue(json, ref idx);
        SkipWhitespace(json, ref idx);
        return val;
    }

    private static void SkipWhitespace(string s, ref int idx)
    {
        while (idx < s.Length)
        {
            char c = s[idx];
            if (c == ' ' || c == '\t' || c == '\r' || c == '\n') idx++;
            else break;
        }
    }

    private static object ParseValue(string s, ref int idx)
    {
        SkipWhitespace(s, ref idx);
        if (idx >= s.Length) throw new FormatException("Nieoczekiwany koniec JSON.");
        char c = s[idx];
        if (c == '{') return ParseObject(s, ref idx);
        if (c == '[') return ParseArray(s, ref idx);
        if (c == '"') return ParseString(s, ref idx);
        if (c == 't' && idx + 4 <= s.Length && s.Substring(idx, 4) == "true") { idx += 4; return true; }
        if (c == 'f' && idx + 5 <= s.Length && s.Substring(idx, 5) == "false") { idx += 5; return false; }
        if (c == 'n' && idx + 4 <= s.Length && s.Substring(idx, 4) == "null") { idx += 4; return null; }
        if (c == '-' || (c >= '0' && c <= '9')) return ParseNumber(s, ref idx);
        throw new FormatException("Nieprawidłowy znak w JSON na pozycji " + idx + ": " + c);
    }

    private static Dictionary<string, object> ParseObject(string s, ref int idx)
    {
        var dict = new Dictionary<string, object>(StringComparer.Ordinal);
        idx++; // '{'
        SkipWhitespace(s, ref idx);
        if (idx < s.Length && s[idx] == '}') { idx++; return dict; }
        while (true)
        {
            SkipWhitespace(s, ref idx);
            if (idx >= s.Length || s[idx] != '"')
                throw new FormatException("Oczekiwano klucza JSON na pozycji " + idx);
            string key = ParseString(s, ref idx);
            SkipWhitespace(s, ref idx);
            if (idx >= s.Length || s[idx] != ':')
                throw new FormatException("Oczekiwano ':' na pozycji " + idx);
            idx++;
            object val = ParseValue(s, ref idx);
            dict[key] = val;
            SkipWhitespace(s, ref idx);
            if (idx >= s.Length) throw new FormatException("Niezamknięty obiekt JSON.");
            if (s[idx] == '}') { idx++; break; }
            if (s[idx] != ',') throw new FormatException("Oczekiwano ',' lub '}' na pozycji " + idx);
            idx++;
        }
        return dict;
    }

    private static List<object> ParseArray(string s, ref int idx)
    {
        var list = new List<object>();
        idx++; // '['
        SkipWhitespace(s, ref idx);
        if (idx < s.Length && s[idx] == ']') { idx++; return list; }
        while (true)
        {
            object val = ParseValue(s, ref idx);
            list.Add(val);
            SkipWhitespace(s, ref idx);
            if (idx >= s.Length) throw new FormatException("Niezamknięta tablica JSON.");
            if (s[idx] == ']') { idx++; break; }
            if (s[idx] != ',') throw new FormatException("Oczekiwano ',' lub ']' na pozycji " + idx);
            idx++;
        }
        return list;
    }

    private static string ParseString(string s, ref int idx)
    {
        idx++; // '"'
        var sb = new StringBuilder();
        while (idx < s.Length)
        {
            char c = s[idx++];
            if (c == '"') return sb.ToString();
            if (c == '\\')
            {
                if (idx >= s.Length) throw new FormatException("Niekompletna sekwencja ucieczki w JSON.");
                char esc = s[idx++];
                switch (esc)
                {
                    case '"': sb.Append('"'); break;
                    case '\\': sb.Append('\\'); break;
                    case '/': sb.Append('/'); break;
                    case 'b': sb.Append('\b'); break;
                    case 'f': sb.Append('\f'); break;
                    case 'n': sb.Append('\n'); break;
                    case 'r': sb.Append('\r'); break;
                    case 't': sb.Append('\t'); break;
                    case 'u':
                        if (idx + 4 > s.Length) throw new FormatException("Niekompletny kod \\uXXXX.");
                        int code = int.Parse(s.Substring(idx, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture);
                        idx += 4;
                        sb.Append((char)code);
                        break;
                    default:
                        throw new FormatException("Nieznana sekwencja ucieczki: \\" + esc);
                }
            }
            else
            {
                sb.Append(c);
            }
        }
        throw new FormatException("Niezamknięty napis JSON.");
    }

    private static object ParseNumber(string s, ref int idx)
    {
        int start = idx;
        bool isFloat = false;
        if (s[idx] == '-') idx++;
        while (idx < s.Length && s[idx] >= '0' && s[idx] <= '9') idx++;
        if (idx < s.Length && s[idx] == '.')
        {
            isFloat = true;
            idx++;
            while (idx < s.Length && s[idx] >= '0' && s[idx] <= '9') idx++;
        }
        if (idx < s.Length && (s[idx] == 'e' || s[idx] == 'E'))
        {
            isFloat = true;
            idx++;
            if (idx < s.Length && (s[idx] == '+' || s[idx] == '-')) idx++;
            while (idx < s.Length && s[idx] >= '0' && s[idx] <= '9') idx++;
        }
        string raw = s.Substring(start, idx - start);
        if (!isFloat)
        {
            long lv;
            if (long.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out lv))
                return lv;
        }
        return double.Parse(raw, NumberStyles.Float, CultureInfo.InvariantCulture);
    }

    public static string Stringify(object obj, bool sortKeys)
    {
        var sb = new StringBuilder();
        WriteJson(obj, sb, sortKeys);
        return sb.ToString();
    }

    private static void WriteJson(object obj, StringBuilder sb, bool sortKeys)
    {
        if (obj == null)
        {
            sb.Append("null");
            return;
        }
        if (obj is bool)
        {
            sb.Append((bool)obj ? "true" : "false");
            return;
        }
        if (obj is int || obj is long || obj is short || obj is byte)
        {
            sb.Append(Convert.ToInt64(obj, CultureInfo.InvariantCulture).ToString(CultureInfo.InvariantCulture));
            return;
        }
        if (obj is double || obj is float || obj is decimal)
        {
            double d = Convert.ToDouble(obj, CultureInfo.InvariantCulture);
            string r = d.ToString("R", CultureInfo.InvariantCulture);
            if (r.IndexOf('.') < 0 && r.IndexOf('e') < 0 && r.IndexOf('E') < 0)
                r += ".0";
            sb.Append(r);
            return;
        }
        string str = obj as string;
        if (str != null)
        {
            WriteString(str, sb);
            return;
        }
        var listStr = obj as IList<string>;
        if (listStr != null)
        {
            sb.Append('[');
            for (int i = 0; i < listStr.Count; i++)
            {
                if (i > 0) sb.Append(',');
                WriteString(listStr[i], sb);
            }
            sb.Append(']');
            return;
        }
        var listObj = obj as System.Collections.IList;
        if (listObj != null)
        {
            sb.Append('[');
            for (int i = 0; i < listObj.Count; i++)
            {
                if (i > 0) sb.Append(',');
                WriteJson(listObj[i], sb, sortKeys);
            }
            sb.Append(']');
            return;
        }
        var dict = obj as System.Collections.IDictionary;
        if (dict != null)
        {
            sb.Append('{');
            if (sortKeys)
            {
                var keys = new List<string>();
                foreach (object k in dict.Keys) keys.Add(Convert.ToString(k, CultureInfo.InvariantCulture));
                keys.Sort(StringComparer.Ordinal);
                for (int i = 0; i < keys.Count; i++)
                {
                    if (i > 0) sb.Append(',');
                    WriteString(keys[i], sb);
                    sb.Append(':');
                    WriteJson(dict[keys[i]], sb, sortKeys);
                }
            }
            else
            {
                bool first = true;
                foreach (System.Collections.DictionaryEntry de in dict)
                {
                    if (!first) sb.Append(',');
                    first = false;
                    WriteString(Convert.ToString(de.Key, CultureInfo.InvariantCulture), sb);
                    sb.Append(':');
                    WriteJson(de.Value, sb, sortKeys);
                }
            }
            sb.Append('}');
            return;
        }
        throw new InvalidOperationException("Nieobsługiwany typ przy serializacji JSON: " + obj.GetType().FullName);
    }

    private static void WriteString(string s, StringBuilder sb)
    {
        sb.Append('"');
        for (int i = 0; i < s.Length; i++)
        {
            char c = s[i];
            switch (c)
            {
                case '"': sb.Append("\\\""); break;
                case '\\': sb.Append("\\\\"); break;
                case '\b': sb.Append("\\b"); break;
                case '\f': sb.Append("\\f"); break;
                case '\n': sb.Append("\\n"); break;
                case '\r': sb.Append("\\r"); break;
                case '\t': sb.Append("\\t"); break;
                default:
                    if (c < 0x20)
                    {
                        sb.Append("\\u");
                        sb.Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                    }
                    else
                    {
                        sb.Append(c);
                    }
                    break;
            }
        }
        sb.Append('"');
    }
}

public static class AsarTool
{
    private static readonly UTF8Encoding Utf8NoBom = new UTF8Encoding(false);

    private static int Align4(int n)
    {
        return (n + 3) & ~3;
    }

    public static Dictionary<string, object> ReadHeader(string asarPath)
    {
        if (!File.Exists(asarPath)) throw new FileNotFoundException("Brak pliku ASAR: " + asarPath);
        using (var fs = new FileStream(asarPath, FileMode.Open, FileAccess.Read, FileShare.Read))
        using (var br = new BinaryReader(fs))
        {
            br.ReadUInt32(); // 4
            br.ReadUInt32(); // header_size
            br.ReadUInt32(); // payload_size
            uint jsonLen = br.ReadUInt32();
            byte[] hdrBytes = br.ReadBytes((int)jsonLen);
            if (hdrBytes.Length != (int)jsonLen) throw new EndOfStreamException("Uszkodzony nagłówek ASAR.");
            string hdrJson = Utf8NoBom.GetString(hdrBytes);
            return (Dictionary<string, object>)MiniJson.Parse(hdrJson);
        }
    }

    public static bool HeaderHasPath(Dictionary<string, object> header, string relSlashPath)
    {
        if (string.IsNullOrEmpty(relSlashPath)) return false;
        return HeaderHasFile(header, relSlashPath.Split('/'));
    }

    public static bool HeaderHasFile(Dictionary<string, object> header, params string[] parts)
    {
        Dictionary<string, object> curr = header;
        for (int i = 0; i < parts.Length; i++)
        {
            object filesObj;
            if (curr == null || !curr.TryGetValue("files", out filesObj)) return false;
            var files = filesObj as Dictionary<string, object>;
            if (files == null) return false;
            object nextObj;
            if (!files.TryGetValue(parts[i], out nextObj)) return false;
            if (i == parts.Length - 1) return true;
            curr = nextObj as Dictionary<string, object>;
        }
        return false;
    }

    private static Dictionary<string, object> CloneDict(Dictionary<string, object> src)
    {
        var copy = new Dictionary<string, object>(StringComparer.Ordinal);
        foreach (var kv in src)
        {
            var sub = kv.Value as Dictionary<string, object>;
            copy[kv.Key] = (sub != null) ? CloneDict(sub) : kv.Value;
        }
        return copy;
    }

    public static Dictionary<string, object> ExtractUnpacked(Dictionary<string, object> node)
    {
        object unpObj;
        if (node.TryGetValue("unpacked", out unpObj) && unpObj is bool && (bool)unpObj)
        {
            return CloneDict(node);
        }
        object filesObj;
        if (!node.TryGetValue("files", out filesObj)) return null;
        var files = filesObj as Dictionary<string, object>;
        if (files == null) return null;

        var zebrane = new Dictionary<string, object>(StringComparer.Ordinal);
        foreach (var kv in files)
        {
            var child = kv.Value as Dictionary<string, object>;
            if (child == null) continue;
            var sub = ExtractUnpacked(child);
            if (sub != null) zebrane[kv.Key] = sub;
        }
        if (zebrane.Count > 0)
        {
            var res = new Dictionary<string, object>(StringComparer.Ordinal);
            res["files"] = zebrane;
            return res;
        }
        return null;
    }

    public static void Unpack(string asarPath, string outDir, out Dictionary<string, object> unpackedMeta)
    {
        if (!File.Exists(asarPath)) throw new FileNotFoundException("Brak pliku ASAR: " + asarPath);
        Directory.CreateDirectory(outDir);

        using (var fs = new FileStream(asarPath, FileMode.Open, FileAccess.Read, FileShare.Read))
        using (var br = new BinaryReader(fs))
        {
            br.ReadUInt32(); // 4
            uint headerSize = br.ReadUInt32();
            br.ReadUInt32(); // payload_size
            uint jsonLen = br.ReadUInt32();
            byte[] hdrBytes = br.ReadBytes((int)jsonLen);
            if (hdrBytes.Length != (int)jsonLen) throw new EndOfStreamException("Uszkodzony nagłówek ASAR.");
            var header = (Dictionary<string, object>)MiniJson.Parse(Utf8NoBom.GetString(hdrBytes));
            long baseOffset = 8L + headerSize;

            unpackedMeta = ExtractUnpacked(header);
            int licznik = 0;
            int pominiete = 0;
            WalkUnpack(fs, header, outDir, baseOffset, ref licznik, ref pominiete);
            Console.WriteLine("Rozpakowano " + licznik + " plików z oryginalnego app.asar (pominięto unpacked: " + pominiete + ").");
        }
    }

    private static void WalkUnpack(
        FileStream fs,
        Dictionary<string, object> node,
        string currDir,
        long baseOffset,
        ref int licznik,
        ref int pominiete)
    {
        object filesObj;
        if (node.TryGetValue("files", out filesObj))
        {
            Directory.CreateDirectory(currDir);
            var files = (Dictionary<string, object>)filesObj;
            foreach (var kv in files)
            {
                WalkUnpack(fs, (Dictionary<string, object>)kv.Value, Path.Combine(currDir, kv.Key), baseOffset, ref licznik, ref pominiete);
            }
            return;
        }

        object unpObj;
        if (node.TryGetValue("unpacked", out unpObj) && unpObj is bool && (bool)unpObj)
        {
            pominiete++;
            return;
        }

        long offset = long.Parse(Convert.ToString(node["offset"], CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);
        int size = Convert.ToInt32(node["size"], CultureInfo.InvariantCulture);
        fs.Seek(baseOffset + offset, SeekOrigin.Begin);
        byte[] buf = new byte[size];
        int readTotal = 0;
        while (readTotal < size)
        {
            int n = fs.Read(buf, readTotal, size - readTotal);
            if (n <= 0) throw new EndOfStreamException("Nieoczekiwany koniec pliku podczas rozpakowywania ASAR.");
            readTotal += n;
        }
        Directory.CreateDirectory(Path.GetDirectoryName(currDir));
        File.WriteAllBytes(currDir, buf);
        licznik++;
    }

    private static void MergeNodes(Dictionary<string, object> cel, Dictionary<string, object> dodatek)
    {
        object unpObj;
        if (dodatek.TryGetValue("unpacked", out unpObj) && unpObj is bool && (bool)unpObj)
            cel["unpacked"] = true;

        object celFilesObj;
        if (!cel.TryGetValue("files", out celFilesObj) || !(celFilesObj is Dictionary<string, object>))
        {
            celFilesObj = new Dictionary<string, object>(StringComparer.Ordinal);
            cel["files"] = celFilesObj;
        }
        var celFiles = (Dictionary<string, object>)celFilesObj;

        object dodFilesObj;
        if (!dodatek.TryGetValue("files", out dodFilesObj)) return;
        var dodFiles = (Dictionary<string, object>)dodFilesObj;

        foreach (var kv in dodFiles)
        {
            var wezel = kv.Value as Dictionary<string, object>;
            if (wezel == null) continue;
            object existingObj;
            if (celFiles.TryGetValue(kv.Key, out existingObj) && existingObj is Dictionary<string, object>)
            {
                var existingDict = (Dictionary<string, object>)existingObj;
                if (existingDict.ContainsKey("files") && wezel.ContainsKey("files"))
                    MergeNodes(existingDict, wezel);
            }
            else
            {
                celFiles[kv.Key] = CloneDict(wezel);
            }
        }
    }

    public static void Pack(string srcDir, string asarPath, Dictionary<string, object> unpackedMeta)
    {
        if (!Directory.Exists(srcDir)) throw new DirectoryNotFoundException("Brak katalogu źródłowego: " + srcDir);
        string parent = Path.GetDirectoryName(asarPath);
        if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);

        var bufs = new List<byte[]>();
        long offsetAcc = 0;
        var tree = BuildPackTree(srcDir, bufs, ref offsetAcc);
        if (unpackedMeta != null)
        {
            MergeNodes(tree, unpackedMeta);
        }

        byte[] jsonBytes = Utf8NoBom.GetBytes(MiniJson.Stringify(tree, false));
        int jsonLen = jsonBytes.Length;
        int paddedLen = Align4(jsonLen);
        byte[] padding = new byte[paddedLen - jsonLen];
        int payloadSize = 4 + paddedLen;
        int headerSize = 4 + payloadSize;

        using (var fs = new FileStream(asarPath, FileMode.Create, FileAccess.Write, FileShare.None))
        using (var bw = new BinaryWriter(fs))
        {
            bw.Write((uint)4);
            bw.Write((uint)headerSize);
            bw.Write((uint)payloadSize);
            bw.Write((uint)jsonLen);
            bw.Write(jsonBytes);
            if (padding.Length > 0) bw.Write(padding);
            foreach (byte[] chunk in bufs)
            {
                bw.Write(chunk);
            }
        }
        Console.WriteLine("Spakowano " + bufs.Count + " plików (" + offsetAcc + " B danych) -> " + asarPath);
    }

    private static Dictionary<string, object> BuildPackTree(string dir, List<byte[]> bufs, ref long offsetAcc)
    {
        var filesDict = new Dictionary<string, object>(StringComparer.Ordinal);
        string[] entries = Directory.GetFileSystemEntries(dir);
        Array.Sort(entries, delegate (string a, string b) {
            return StringComparer.Ordinal.Compare(Path.GetFileName(a), Path.GetFileName(b));
        });

        foreach (string entry in entries)
        {
            string name = Path.GetFileName(entry);
            if (Directory.Exists(entry))
            {
                filesDict[name] = BuildPackTree(entry, bufs, ref offsetAcc);
            }
            else if (File.Exists(entry))
            {
                byte[] dane = File.ReadAllBytes(entry);
                int size = dane.Length;
                var info = new Dictionary<string, object>(StringComparer.Ordinal);
                info["size"] = (long)size;
                info["offset"] = offsetAcc.ToString(CultureInfo.InvariantCulture);
                filesDict[name] = info;
                bufs.Add(dane);
                offsetAcc += size;
            }
        }
        var node = new Dictionary<string, object>(StringComparer.Ordinal);
        node["files"] = filesDict;
        return node;
    }
}

public static class TsvHelper
{
    public static List<Dictionary<string, string>> ReadTsvRows(string path)
    {
        var rows = new List<Dictionary<string, string>>();
        string txt = File.ReadAllText(path, new UTF8Encoding(false));
        var records = ParseTsvRecords(txt);
        if (records.Count == 0) return rows;
        var headers = records[0];
        for (int i = 1; i < records.Count; i++)
        {
            var rec = records[i];
            if (rec.Count == 0 || (rec.Count == 1 && rec[0] == "")) continue;
            var dict = new Dictionary<string, string>(StringComparer.Ordinal);
            for (int c = 0; c < headers.Count && c < rec.Count; c++)
            {
                dict[headers[c]] = rec[c];
            }
            rows.Add(dict);
        }
        return rows;
    }

    private static List<List<string>> ParseTsvRecords(string txt)
    {
        var records = new List<List<string>>();
        var row = new List<string>();
        var field = new StringBuilder();
        bool inQuotes = false;
        int i = 0;
        int n = txt.Length;

        while (i < n)
        {
            char c = txt[i];
            if (inQuotes)
            {
                if (c == '"')
                {
                    if (i + 1 < n && txt[i + 1] == '"')
                    {
                        field.Append('"');
                        i += 2;
                    }
                    else
                    {
                        inQuotes = false;
                        i++;
                    }
                }
                else
                {
                    field.Append(c);
                    i++;
                }
            }
            else
            {
                if (c == '"' && field.Length == 0)
                {
                    inQuotes = true;
                    i++;
                }
                else if (c == '\t')
                {
                    row.Add(field.ToString());
                    field.Length = 0;
                    i++;
                }
                else if (c == '\r')
                {
                    if (i + 1 < n && txt[i + 1] == '\n') i++;
                    row.Add(field.ToString());
                    field.Length = 0;
                    records.Add(row);
                    row = new List<string>();
                    i++;
                }
                else if (c == '\n')
                {
                    row.Add(field.ToString());
                    field.Length = 0;
                    records.Add(row);
                    row = new List<string>();
                    i++;
                }
                else
                {
                    field.Append(c);
                    i++;
                }
            }
        }
        if (field.Length > 0 || row.Count > 0)
        {
            row.Add(field.ToString());
            records.Add(row);
        }
        return records;
    }
}

public static class NightRoadPatcher
{
    private static readonly UTF8Encoding Utf8NoBom = new UTF8Encoding(false);
    private static readonly Regex ReLabelLine = new Regex(@"^\s*\*label\s+([^\s]+)", RegexOptions.IgnoreCase);
    private static readonly Regex ReCreateLine = new Regex(@"^\s*\*create\s+([A-Za-z_][A-Za-z0-9_]*)\s+(.+?)\s*$", RegexOptions.IgnoreCase);
    private static readonly Regex ReAchLine = new Regex(@"^\s*\*achievement\s+([A-Za-z0-9_]+)\s+(?:visible|hidden)\s+\d+\s+(.+?)\s*$", RegexOptions.IgnoreCase);
    private static readonly Regex ReSlug = new Regex(@"[^a-z0-9]+");
    private static readonly HashSet<string> FormyZmiennych = new HashSet<string>(new[] {
        "mian", "dop", "cel", "bier", "narz", "msc", "wol", "lm", "rodz"
    });

    private static string WczytajCrcTable(string utilJsPath)
    {
        string txt = File.ReadAllText(utilJsPath, Utf8NoBom);
        var m = Regex.Match(txt, "crcTable\\s*=\\s*\"([^\"]+)\"");
        if (!m.Success) throw new InvalidOperationException("Nie znaleziono crcTable w " + utilJsPath);
        return m.Groups[1].Value;
    }

    private static int Crc32Js(string tekst, string crcTable)
    {
        uint crc = 0xFFFFFFFFu;
        for (int i = 0; i < tekst.Length; i++)
        {
            uint code = (uint)(((int)tekst[i]) & 0xFF);
            int n = (int)((crc ^ code) & 0xFFu);
            uint x = uint.Parse(crcTable.Substring(n * 9, 8), NumberStyles.HexNumber, CultureInfo.InvariantCulture);
            crc = (crc >> 8) ^ x;
        }
        return unchecked((int)(crc ^ 0xFFFFFFFFu));
    }

    private static Dictionary<string, object> ParsujEtykiety(List<string> lines)
    {
        var labels = new Dictionary<string, object>(StringComparer.Ordinal);
        for (int idx = 0; idx < lines.Count; idx++)
        {
            string line = lines[idx];
            if (idx == 0 && line.Length > 0 && line[0] == '\ufeff')
                line = line.Substring(1);
            var m = ReLabelLine.Match(line);
            if (m.Success)
            {
                string lbl = m.Groups[1].Value.ToLowerInvariant();
                if (!labels.ContainsKey(lbl))
                    labels[lbl] = (long)idx;
            }
        }
        return labels;
    }

    private static Dictionary<string, object> CloneJsonDict(Dictionary<string, object> src)
    {
        return (Dictionary<string, object>)MiniJson.Parse(MiniJson.Stringify(src, false));
    }

    private static void WczytajKodPl(
        Dictionary<string, object> manifest,
        string kodPlDir,
        out Dictionary<string, object> scalony,
        out Dictionary<string, Dictionary<int, List<string>>> wstawki)
    {
        scalony = CloneJsonDict(manifest);
        wstawki = new Dictionary<string, Dictionary<int, List<string>>>(StringComparer.Ordinal);

        string naklPath = Path.Combine(kodPlDir, "manifest_kod_pl.json");
        if (File.Exists(naklPath))
        {
            var nakl = (Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(naklPath, Utf8NoBom));
            foreach (var kv in nakl)
            {
                string scena = kv.Key;
                var wpis = (Dictionary<string, object>)kv.Value;
                if (scalony.ContainsKey(scena))
                {
                    var doc = (Dictionary<string, object>)scalony[scena];
                    var docRek = (List<object>)doc["rekordy"];
                    var znane = new HashSet<long>();
                    foreach (object ro in docRek)
                    {
                        znane.Add(Convert.ToInt64(((Dictionary<string, object>)ro)["linia"], CultureInfo.InvariantCulture));
                    }
                    foreach (object ro in (List<object>)wpis["rekordy"])
                    {
                        var r = (Dictionary<string, object>)ro;
                        long nr = Convert.ToInt64(r["linia"], CultureInfo.InvariantCulture);
                        if (znane.Contains(nr))
                            throw new InvalidOperationException("Nakładka powtarza linię " + nr + " w " + scena);
                        docRek.Add(r);
                    }
                }
                else
                {
                    scalony[scena] = wpis;
                }
            }
        }

        string wstPath = Path.Combine(kodPlDir, "wstawki.tsv");
        if (File.Exists(wstPath))
        {
            foreach (var w in TsvHelper.ReadTsvRows(wstPath))
            {
                string sc = w["scena"];
                int poLinii = int.Parse(w["po_linii"], CultureInfo.InvariantCulture);
                string tekst = w["tekst"];
                Dictionary<int, List<string>> mapaSc;
                if (!wstawki.TryGetValue(sc, out mapaSc))
                {
                    mapaSc = new Dictionary<int, List<string>>();
                    wstawki[sc] = mapaSc;
                }
                List<string> lista;
                if (!mapaSc.TryGetValue(poLinii, out lista))
                {
                    lista = new List<string>();
                    mapaSc[poLinii] = lista;
                }
                lista.Add(tekst);
            }
        }
    }

    private static string Slug(string tekst)
    {
        string s = ReSlug.Replace(tekst.ToLowerInvariant(), "_").Trim('_');
        return string.IsNullOrEmpty(s) ? "x" : s;
    }

    private static Dictionary<string, Dictionary<int, List<string>>> CloneWstawki(
        Dictionary<string, Dictionary<int, List<string>>> src)
    {
        var copy = new Dictionary<string, Dictionary<int, List<string>>>(StringComparer.Ordinal);
        foreach (var sc in src)
        {
            var mapa = new Dictionary<int, List<string>>();
            foreach (var ln in sc.Value)
            {
                mapa[ln.Key] = new List<string>(ln.Value);
            }
            copy[sc.Key] = mapa;
        }
        return copy;
    }

    private static void PodmienDomyslneStartup(
        Dictionary<string, Dictionary<int, List<string>>> wstawki,
        Dictionary<string, string> zmiennePl,
        out Dictionary<string, Dictionary<int, List<string>>> noweWstawki,
        out Dictionary<string, object> migracje)
    {
        noweWstawki = CloneWstawki(wstawki);
        migracje = new Dictionary<string, object>(StringComparer.Ordinal);
        Dictionary<int, List<string>> startupWstawki;
        if (!noweWstawki.TryGetValue("startup", out startupWstawki)) return;

        var enStart = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var linie in startupWstawki.Values)
        {
            foreach (string ln in linie)
            {
                var m = ReCreateLine.Match(ln);
                if (!m.Success || m.Groups[1].Value.IndexOf('_') < 0) continue;
                string pelna = m.Groups[1].Value;
                int lastUnd = pelna.LastIndexOf('_');
                string zm = pelna.Substring(0, lastUnd);
                string fm = pelna.Substring(lastUnd + 1);
                if (!FormyZmiennych.Contains(fm) || fm == "rodz") continue;
                string rawVal = m.Groups[2].Value.Trim();
                if (rawVal.Length >= 2 && rawVal[0] == '"' && rawVal[rawVal.Length - 1] == '"')
                {
                    string val = rawVal.Substring(1, rawVal.Length - 2);
                    if (!string.IsNullOrEmpty(val) && val != "undetermined")
                        enStart[zm] = val;
                }
            }
        }

        var migracjeAll = new Dictionary<string, Dictionary<string, object>>(StringComparer.Ordinal);
        foreach (var linie in startupWstawki.Values)
        {
            for (int idx = 0; idx < linie.Count; idx++)
            {
                var m = ReCreateLine.Match(linie[idx]);
                if (!m.Success || m.Groups[1].Value.IndexOf('_') < 0) continue;
                string pelna = m.Groups[1].Value;
                int lastUnd = pelna.LastIndexOf('_');
                string zm = pelna.Substring(0, lastUnd);
                string fm = pelna.Substring(lastUnd + 1);
                if (!FormyZmiennych.Contains(fm) || !enStart.ContainsKey(zm)) continue;
                string klucz = zm + "." + Slug(enStart[zm]) + "." + fm;
                string rawPl;
                if (!zmiennePl.TryGetValue(klucz, out rawPl)) continue;

                object plVal;
                if (fm == "rodz")
                {
                    long rodzVal = long.Parse(rawPl.Trim(), CultureInfo.InvariantCulture);
                    plVal = rodzVal;
                    linie[idx] = "*create " + zm + "_rodz " + rodzVal.ToString(CultureInfo.InvariantCulture);
                }
                else
                {
                    plVal = rawPl;
                    linie[idx] = "*create " + zm + "_" + fm + " \"" + rawPl + "\"";
                }

                Dictionary<string, object> entry;
                if (!migracjeAll.TryGetValue(zm, out entry))
                {
                    entry = new Dictionary<string, object>(StringComparer.Ordinal);
                    entry["en"] = enStart[zm];
                    entry["pl"] = new Dictionary<string, object>(StringComparer.Ordinal);
                    migracjeAll[zm] = entry;
                }
                ((Dictionary<string, object>)entry["pl"])[zm + "_" + fm] = plVal;
            }
        }

        foreach (var kv in migracjeAll)
        {
            string enVal = (string)kv.Value["en"];
            var plDict = (Dictionary<string, object>)kv.Value["pl"];
            bool zmienione = false;
            foreach (var pkv in plDict)
            {
                if (pkv.Key.EndsWith("_rodz", StringComparison.Ordinal))
                {
                    if (Convert.ToInt64(pkv.Value, CultureInfo.InvariantCulture) != 1L) { zmienione = true; break; }
                }
                else
                {
                    if (!Equals(pkv.Value, enVal)) { zmienione = true; break; }
                }
            }
            if (zmienione) migracje[kv.Key] = kv.Value;
        }
    }

    private static Dictionary<string, object> WyciagnijDomyslneKodPl(
        Dictionary<string, Dictionary<int, List<string>>> wstawki)
    {
        var domyslne = new Dictionary<string, object>(StringComparer.Ordinal);
        Dictionary<int, List<string>> startupWst;
        if (!wstawki.TryGetValue("startup", out startupWst)) return domyslne;

        foreach (var linie in startupWst.Values)
        {
            foreach (string ln in linie)
            {
                var m = ReCreateLine.Match(ln);
                if (!m.Success) continue;
                string nazwa = m.Groups[1].Value;
                string rawVal = m.Groups[2].Value.Trim();
                object val;
                if (rawVal.Length >= 2 && rawVal[0] == '"' && rawVal[rawVal.Length - 1] == '"')
                {
                    val = rawVal.Substring(1, rawVal.Length - 2);
                }
                else if (string.Equals(rawVal, "true", StringComparison.OrdinalIgnoreCase))
                {
                    val = true;
                }
                else if (string.Equals(rawVal, "false", StringComparison.OrdinalIgnoreCase))
                {
                    val = false;
                }
                else
                {
                    long lv;
                    double dv;
                    if (long.TryParse(rawVal, NumberStyles.Integer, CultureInfo.InvariantCulture, out lv))
                        val = lv;
                    else if (double.TryParse(rawVal, NumberStyles.Float, CultureInfo.InvariantCulture, out dv))
                        val = dv;
                    else
                        val = rawVal;
                }
                domyslne[nazwa] = val;
            }
        }
        return domyslne;
    }

    private static List<string> SplitLinesExact(string text)
    {
        var linie = new List<string>();
        int start = 0;
        int n = text.Length;
        for (int i = 0; i < n; i++)
        {
            if (text[i] == '\n')
            {
                int len = (i > start && text[i - 1] == '\r') ? (i - 1 - start) : (i - start);
                linie.Add(text.Substring(start, len));
                start = i + 1;
            }
        }
        if (start < n)
            linie.Add(text.Substring(start));
        return linie;
    }

    private static Dictionary<string, object> WyciagnijOsiagnieciaPl(
        string origStartupTxt,
        Dictionary<string, string> startupPl)
    {
        var linie = SplitLinesExact(File.ReadAllText(origStartupTxt, Utf8NoBom));
        var osiagniecia = new Dictionary<string, object>(StringComparer.Ordinal);
        int i = 0;
        while (i < linie.Count)
        {
            var m = ReAchLine.Match(linie[i]);
            if (!m.Success) { i++; continue; }

            string achId = m.Groups[1].Value;
            string kluczTyt = "L" + (i + 1).ToString("D5", CultureInfo.InvariantCulture);
            string tytulPl;
            if (!startupPl.TryGetValue(kluczTyt, out tytulPl))
                throw new KeyNotFoundException("Brak tłumaczenia tytułu osiągnięcia " + achId + " (" + kluczTyt + ")");

            var opisy = new List<string>();
            int j = i + 1;
            while (j < linie.Count && opisy.Count < 2)
            {
                string rawLn = linie[j];
                if (string.IsNullOrWhiteSpace(rawLn)) { j++; continue; }
                if (!char.IsWhiteSpace(rawLn[0])) break;
                string kluczOp = "L" + (j + 1).ToString("D5", CultureInfo.InvariantCulture);
                string opisPl;
                if (startupPl.TryGetValue(kluczOp, out opisPl)) opisy.Add(opisPl);
                j++;
            }
            if (opisy.Count == 0)
                throw new KeyNotFoundException("Brak tłumaczenia opisu osiągnięcia " + achId);

            var wpis = new Dictionary<string, object>(StringComparer.Ordinal);
            wpis["title"] = tytulPl;
            wpis["pre"] = opisy[0];
            wpis["earned"] = (opisy.Count > 1) ? opisy[1] : opisy[0];
            osiagniecia[achId] = wpis;
            i = j;
        }
        return osiagniecia;
    }

    private static void ZlozScene(
        byte[] origBytes,
        Dictionary<string, object> wpisManifestu,
        Dictionary<string, string> teksty,
        Dictionary<int, List<string>> wstawki,
        out byte[] outBytes,
        out List<string> jsLines)
    {
        bool hasBom = (bool)wpisManifestu["bom"];
        string origText;
        if (origBytes.Length >= 3 && origBytes[0] == 0xEF && origBytes[1] == 0xBB && origBytes[2] == 0xBF)
            origText = Utf8NoBom.GetString(origBytes, 3, origBytes.Length - 3);
        else
            origText = Utf8NoBom.GetString(origBytes);

        var eolsRaw = (List<object>)wpisManifestu["linie_eol"];
        var eols = new List<string>(eolsRaw.Count);
        foreach (object e in eolsRaw) eols.Add((string)e);

        var origLines = new List<string>();
        int pos = 0;
        int n = origText.Length;
        while (pos < n)
        {
            int nl = origText.IndexOf('\n', pos);
            if (nl == -1)
            {
                origLines.Add(origText.Substring(pos));
                break;
            }
            if (nl > pos && origText[nl - 1] == '\r')
                origLines.Add(origText.Substring(pos, nl - 1 - pos));
            else
                origLines.Add(origText.Substring(pos, nl - pos));
            pos = nl + 1;
        }

        if (origLines.Count != eols.Count)
            throw new InvalidOperationException("Niezgodna liczba linii w " + wpisManifestu["plik"] + ": " + origLines.Count + " != " + eols.Count);

        var poLinii = new Dictionary<int, Dictionary<string, object>>();
        foreach (object ro in (List<object>)wpisManifestu["rekordy"])
        {
            var r = (Dictionary<string, object>)ro;
            int nr = Convert.ToInt32(r["linia"], CultureInfo.InvariantCulture);
            poLinii[nr] = r;
        }

        if (wstawki == null) wstawki = new Dictionary<int, List<string>>();
        string eolWst = "\n";
        foreach (string e in eols)
        {
            if (!string.IsNullOrEmpty(e)) { eolWst = e; break; }
        }

        var noweLinie = new List<string>();
        var noweEol = new List<string>();
        for (int idx = 0; idx < origLines.Count; idx++)
        {
            int nr = idx + 1;
            string linia = origLines[idx];
            string eol = eols[idx];
            Dictionary<string, object> rec;
            if (!poLinii.TryGetValue(nr, out rec))
            {
                noweLinie.Add(linia);
            }
            else
            {
                string klucz = (string)rec["klucz"];
                string tresc;
                if (!teksty.TryGetValue(klucz, out tresc))
                    throw new KeyNotFoundException("Brak klucza " + klucz + " w " + wpisManifestu["plik"]);
                noweLinie.Add((string)rec["prefiks"] + tresc + (string)rec["sufiks"]);
            }

            List<string> dodatki;
            if (wstawki.TryGetValue(nr, out dodatki) && dodatki.Count > 0)
            {
                noweEol.Add(string.IsNullOrEmpty(eol) ? eolWst : eol);
                for (int d = 0; d < dodatki.Count; d++)
                {
                    noweLinie.Add(dodatki[d]);
                    noweEol.Add((d == dodatki.Count - 1) ? eol : eolWst);
                }
            }
            else
            {
                noweEol.Add(eol);
            }
        }

        foreach (int kluczNr in wstawki.Keys)
        {
            if (kluczNr < 1 || kluczNr > origLines.Count)
                throw new InvalidOperationException("Wstawki poza zakresem linii w " + wpisManifestu["plik"] + ": " + kluczNr);
        }

        var sb = new StringBuilder();
        for (int i = 0; i < noweLinie.Count; i++)
        {
            sb.Append(noweLinie[i]);
            sb.Append(noweEol[i]);
        }
        string zlozony = sb.ToString();
        byte[] body = Utf8NoBom.GetBytes(zlozony);
        if (hasBom)
        {
            outBytes = new byte[3 + body.Length];
            outBytes[0] = 0xEF; outBytes[1] = 0xBB; outBytes[2] = 0xBF;
            Buffer.BlockCopy(body, 0, outBytes, 3, body.Length);
        }
        else
        {
            outBytes = body;
        }

        string normalized = zlozony.Replace("\r\n", "\n");
        jsLines = new List<string>(normalized.Split('\n'));
    }

    private static Dictionary<string, string> ReadJsonStringMap(string path)
    {
        var raw = (Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(path, Utf8NoBom));
        var res = new Dictionary<string, string>(raw.Count, StringComparer.Ordinal);
        foreach (var kv in raw) res[kv.Key] = (string)kv.Value;
        return res;
    }

    private static void CopyDirectory(string src, string dst)
    {
        Directory.CreateDirectory(dst);
        foreach (string dir in Directory.GetDirectories(src, "*", SearchOption.AllDirectories))
        {
            Directory.CreateDirectory(dst + dir.Substring(src.Length));
        }
        foreach (string file in Directory.GetFiles(src, "*", SearchOption.AllDirectories))
        {
            string target = dst + file.Substring(src.Length);
            Directory.CreateDirectory(Path.GetDirectoryName(target));
            File.Copy(file, target, true);
        }
    }

    private static string ReplaceOnce(string text, string oldValue, string newValue)
    {
        int pos = text.IndexOf(oldValue, StringComparison.Ordinal);
        if (pos < 0) return text;
        return text.Substring(0, pos) + newValue + text.Substring(pos + oldValue.Length);
    }

    private static string ResolveSceneDir(object katalogObj, string orygScenes, string kodPlDir)
    {
        string raw = katalogObj as string;
        if (string.IsNullOrEmpty(raw)) return orygScenes;
        string norm = raw.Replace('\\', '/').TrimEnd('/');
        if (norm == "kod_pl") return kodPlDir;
        if (norm.StartsWith("kod_pl/", StringComparison.Ordinal))
        {
            string sub = norm.Substring("kod_pl/".Length).Replace('/', Path.DirectorySeparatorChar);
            return Path.Combine(kodPlDir, sub);
        }
        return raw;
    }

    public static void PatchujAsar(
        string asarWejscie,
        string asarWyjscie,
        string danePlDir,
        string manifestPath,
        string kodPlDir,
        string grafikiPlDir)
    {
        if (!File.Exists(asarWejscie)) throw new FileNotFoundException("Brak wejściowego pliku ASAR: " + asarWejscie);

        string tmpDir = Path.Combine(Path.GetTempPath(), "nr_pl_patch_" + Guid.NewGuid().ToString("N"));
        try
        {
            string origDir = Path.Combine(tmpDir, "orig");
            string patchedDir = Path.Combine(tmpDir, "patched");
            Dictionary<string, object> unpackedMeta;
            AsarTool.Unpack(asarWejscie, origDir, out unpackedMeta);

            string origDeploy = Path.Combine(origDir, "deploy");
            if (!File.Exists(Path.Combine(origDeploy, "scenes", "startup.txt")) ||
                !File.Exists(Path.Combine(origDeploy, "util.js")))
            {
                throw new InvalidOperationException("Wybrany plik app.asar nie wygląda na instalację Vampire: The Masquerade — Night Road.");
            }
            if (File.Exists(Path.Combine(origDeploy, "lang_pl.js")))
            {
                throw new InvalidOperationException("Plik app.asar jest już spatchowany. Użyj oryginalnego app.asar (lub kopii app.asar.oryginal).");
            }

            var rawManifest = (Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(manifestPath, Utf8NoBom));
            Dictionary<string, object> manifest;
            Dictionary<string, Dictionary<int, List<string>>> wstawki;
            WczytajKodPl(rawManifest, kodPlDir, out manifest, out wstawki);

            string zmPlPath = Path.Combine(danePlDir, "zmienne_pl.json");
            var zmPlTeksty = File.Exists(zmPlPath)
                ? ReadJsonStringMap(zmPlPath)
                : new Dictionary<string, string>(StringComparer.Ordinal);

            Dictionary<string, object> migracjeEnPl;
            PodmienDomyslneStartup(wstawki, zmPlTeksty, out wstawki, out migracjeEnPl);

            string crcTable = WczytajCrcTable(Path.Combine(origDeploy, "util.js"));
            CopyDirectory(origDir, patchedDir);

            string patchedDeploy = Path.Combine(patchedDir, "deploy");
            string patchedScenes = Path.Combine(patchedDeploy, "scenes");
            string patchedScenesEn = Path.Combine(patchedDeploy, "scenes_en");
            string origScenes = Path.Combine(origDeploy, "scenes");

            if (Directory.Exists(patchedScenesEn)) Directory.Delete(patchedScenesEn, true);
            CopyDirectory(origScenes, patchedScenesEn);

            var plPngNames = new List<string>();
            if (Directory.Exists(grafikiPlDir))
            {
                string patchedImgPl = Path.Combine(patchedDeploy, "img_pl");
                Directory.CreateDirectory(patchedImgPl);
                string[] pngs = Directory.GetFiles(grafikiPlDir, "*.png");
                Array.Sort(pngs, StringComparer.Ordinal);
                foreach (string png in pngs)
                {
                    string name = Path.GetFileName(png);
                    File.Copy(png, Path.Combine(patchedImgPl, name), true);
                    plPngNames.Add(name);
                }
            }

            var scenyKeys = new List<string>(manifest.Keys);
            scenyKeys.Sort(StringComparer.Ordinal);
            foreach (string scena in scenyKeys)
            {
                var wpis = (Dictionary<string, object>)manifest[scena];
                object katObj;
                wpis.TryGetValue("katalog", out katObj);
                string katSrc = ResolveSceneDir(katObj, origScenes, kodPlDir);
                string plikNazwa = (string)wpis["plik"];
                byte[] origBytes = File.ReadAllBytes(Path.Combine(katSrc, plikNazwa));
                var teksty = ReadJsonStringMap(Path.Combine(danePlDir, scena + ".json"));

                Dictionary<int, List<string>> wstSc = null;
                wstawki.TryGetValue(scena, out wstSc);

                byte[] outBytes;
                List<string> jsLines;
                ZlozScene(origBytes, wpis, teksty, wstSc, out outBytes, out jsLines);

                File.WriteAllBytes(Path.Combine(patchedScenes, plikNazwa), outBytes);

                var compiled = new Dictionary<string, object>(StringComparer.Ordinal);
                compiled["crc"] = (long)Crc32Js(string.Join("\n", jsLines.ToArray()), crcTable);
                compiled["lines"] = jsLines;
                compiled["labels"] = ParsujEtykiety(jsLines);
                File.WriteAllText(
                    Path.Combine(patchedScenes, plikNazwa + ".json"),
                    MiniJson.Stringify(compiled, false),
                    Utf8NoBom
                );
            }

            var startupPl = ReadJsonStringMap(Path.Combine(danePlDir, "startup.json"));
            var osiagnieciaPl = WyciagnijOsiagnieciaPl(Path.Combine(origScenes, "startup.txt"), startupPl);
            var domyslneKodPl = WyciagnijDomyslneKodPl(wstawki);

            string templatePath = Path.Combine(kodPlDir, "ui", "lang_pl_template.js");
            if (!File.Exists(templatePath))
                throw new FileNotFoundException("Brak szablonu lang_pl_template.js: " + templatePath);

            plPngNames.Sort(StringComparer.Ordinal);
            string langJs = File.ReadAllText(templatePath, Utf8NoBom);
            langJs = ReplaceOnce(langJs, "/*__NR_PL_IMAGES__*/[]", MiniJson.Stringify(plPngNames, false));
            langJs = ReplaceOnce(langJs, "/*__NR_PL_DEFAULTS__*/{}", MiniJson.Stringify(domyslneKodPl, true));
            langJs = ReplaceOnce(langJs, "/*__NR_PL_EN_MIGRATIONS__*/{}", MiniJson.Stringify(migracjeEnPl, true));
            langJs = ReplaceOnce(langJs, "/*__NR_PL_ACHIEVEMENTS__*/{}", MiniJson.Stringify(osiagnieciaPl, true));
            File.WriteAllText(Path.Combine(patchedDeploy, "lang_pl.js"), langJs, Utf8NoBom);

            string uiDir = Path.Combine(kodPlDir, "ui");
            foreach (string uiPlik in new[] { "hud_pl.css", "hud_pl.js", "theme_vamp_pl.css", "theme_vamp_pl.js" })
            {
                string srcUi = Path.Combine(uiDir, uiPlik);
                if (File.Exists(srcUi))
                    File.Copy(srcUi, Path.Combine(patchedDeploy, uiPlik), true);
            }

            string indexPath = Path.Combine(patchedDeploy, "index.html");
            string indexHtml = File.ReadAllText(indexPath, Utf8NoBom);
            string tagMyGame = "<script src=\"mygame.js\"></script>";
            string tagLang = "<script src=\"lang_pl.js\"></script>";
            string tagHudCss = "<link href=\"hud_pl.css\" rel=\"stylesheet\" type=\"text/css\">";
            string tagThemeCss = "<link href=\"theme_vamp_pl.css\" rel=\"stylesheet\" type=\"text/css\">";
            string tagHudJs = "<script src=\"hud_pl.js\"></script>";
            string tagThemeJs = "<script src=\"theme_vamp_pl.js\"></script>";
            if (indexHtml.IndexOf(tagMyGame, StringComparison.Ordinal) < 0)
                throw new InvalidOperationException("Nie znaleziono <script src=\"mygame.js\"></script> w deploy/index.html");

            bool zmienionoHtml = false;
            if (indexHtml.IndexOf(tagLang, StringComparison.Ordinal) < 0)
            {
                indexHtml = ReplaceOnce(indexHtml, tagMyGame, tagMyGame + "\n" + tagLang);
                zmienionoHtml = true;
            }
            var wstawkaUi = new List<string>();
            if (File.Exists(Path.Combine(patchedDeploy, "hud_pl.css")) && indexHtml.IndexOf(tagHudCss, StringComparison.Ordinal) < 0)
                wstawkaUi.Add(tagHudCss);
            if (File.Exists(Path.Combine(patchedDeploy, "theme_vamp_pl.css")) && indexHtml.IndexOf(tagThemeCss, StringComparison.Ordinal) < 0)
                wstawkaUi.Add(tagThemeCss);
            if (File.Exists(Path.Combine(patchedDeploy, "hud_pl.js")) && indexHtml.IndexOf(tagHudJs, StringComparison.Ordinal) < 0)
                wstawkaUi.Add(tagHudJs);
            if (File.Exists(Path.Combine(patchedDeploy, "theme_vamp_pl.js")) && indexHtml.IndexOf(tagThemeJs, StringComparison.Ordinal) < 0)
                wstawkaUi.Add(tagThemeJs);
            if (wstawkaUi.Count > 0)
            {
                indexHtml = ReplaceOnce(indexHtml, tagLang, tagLang + "\n" + string.Join("\n", wstawkaUi.ToArray()));
                zmienionoHtml = true;
            }
            if (zmienionoHtml)
            {
                File.WriteAllText(indexPath, indexHtml, Utf8NoBom);
            }

            foreach (string scWst in wstawki.Keys)
            {
                if (!manifest.ContainsKey(scWst))
                    throw new InvalidOperationException("Wstawki dla nieznanej sceny: " + scWst);
            }

            Console.WriteLine(
                "Zbudowano paczkę PL+EN (" + manifest.Count + " scen PL + scenes_en, " +
                plPngNames.Count + " grafik PNG w img_pl/, " +
                osiagnieciaPl.Count + " osiągnięć PL, " +
                domyslneKodPl.Count + " zmiennych kod_pl)."
            );

            AsarTool.Pack(patchedDir, asarWyjscie, unpackedMeta);
        }
        finally
        {
            if (Directory.Exists(tmpDir))
            {
                try { Directory.Delete(tmpDir, true); } catch { }
            }
        }
    }
}
'@

if (-not ("NightRoadPatcher" -as [type])) {
    Add-Type -TypeDefinition $csSource -Language CSharp
}

function Znajdz-ResourcesWKatalogu {
    param([string]$Sciezka)
    if ([string]::IsNullOrWhiteSpace($Sciezka)) { return $null }
    $wyczyszczona = $Sciezka.Trim().Trim('"').Trim("'")
    if ([string]::IsNullOrWhiteSpace($wyczyszczona)) { return $null }
    try {
        if ([System.IO.File]::Exists($wyczyszczona) -and
            ([System.IO.Path]::GetFileName($wyczyszczona) -ieq "app.asar")) {
            return [System.IO.Path]::GetDirectoryName($wyczyszczona)
        }
        $kandydaci = @(
            ([System.IO.Path]::Combine($wyczyszczona, "resources")),
            $wyczyszczona
        )
        foreach ($res in $kandydaci) {
            if ([System.IO.File]::Exists([System.IO.Path]::Combine($res, "app.asar")) -or
                [System.IO.File]::Exists([System.IO.Path]::Combine($res, "app.asar.oryginal"))) {
                return $res
            }
        }
    } catch {
        return $null
    }
    return $null
}

function Wykryj-KatalogGrySteam {
    $kandydaciSteam = New-Object System.Collections.Generic.List[string]
    foreach ($regPath in @("HKCU:\Software\Valve\Steam", "HKLM:\SOFTWARE\WOW6432Node\Valve\Steam", "HKLM:\SOFTWARE\Valve\Steam")) {
        if (Test-Path $regPath) {
            try {
                $props = Get-ItemProperty -Path $regPath -ErrorAction SilentlyContinue
                if ($props.SteamPath) { $kandydaciSteam.Add([string]$props.SteamPath) }
                if ($props.InstallPath) { $kandydaciSteam.Add([string]$props.InstallPath) }
            } catch {}
        }
    }
    foreach ($envDir in @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA)) {
        if (-not [string]::IsNullOrWhiteSpace($envDir)) {
            $kandydaciSteam.Add([System.IO.Path]::Combine($envDir, "Steam"))
        }
    }
    try {
        foreach ($drv in [System.IO.DriveInfo]::GetDrives()) {
            try {
                if ($drv.IsReady -and ($drv.DriveType -eq [System.IO.DriveType]::Fixed -or $drv.DriveType -eq [System.IO.DriveType]::Removable)) {
                    $root = $drv.RootDirectory.FullName
                    $kandydaciSteam.Add([System.IO.Path]::Combine($root, "Steam"))
                    $kandydaciSteam.Add([System.IO.Path]::Combine($root, "SteamLibrary"))
                    $kandydaciSteam.Add([System.IO.Path]::Combine($root, "Games\Steam"))
                }
            } catch {}
        }
    } catch {}

    $biblioteki = New-Object System.Collections.Generic.List[string]
    $widziane = New-Object System.Collections.Generic.HashSet[string]([System.StringComparer]::OrdinalIgnoreCase)

    $dodajBib = {
        param([string]$p)
        if ([string]::IsNullOrWhiteSpace($p)) { return }
        try {
            if ([System.IO.Directory]::Exists($p)) {
                $pelna = [System.IO.Path]::GetFullPath($p)
                if ($widziane.Add($pelna)) { $biblioteki.Add($pelna) }
            }
        } catch {}
    }

    foreach ($k in $kandydaciSteam) {
        if ([string]::IsNullOrWhiteSpace($k)) { continue }
        try {
            if (-not [System.IO.Directory]::Exists($k)) { continue }
        } catch {
            continue
        }
        & $dodajBib $k
        foreach ($vdfRel in @("steamapps\libraryfolders.vdf", "config\libraryfolders.vdf")) {
            try {
                $vdf = [System.IO.Path]::Combine($k, $vdfRel)
                if ([System.IO.File]::Exists($vdf)) {
                    $txt = [System.IO.File]::ReadAllText($vdf, [System.Text.Encoding]::UTF8)
                    $matches = [regex]::Matches($txt, '"path"\s+"([^"]+)"', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
                    foreach ($m in $matches) {
                        $sc = $m.Groups[1].Value.Replace("\\", "\")
                        & $dodajBib $sc
                    }
                }
            } catch {}
        }
    }

    foreach ($bib in $biblioteki) {
        try {
            $common = [System.IO.Path]::Combine($bib, "steamapps\common")
            if (-not [System.IO.Directory]::Exists($common)) { continue }
            $podkatalogi = Get-ChildItem -LiteralPath $common -Directory -ErrorAction SilentlyContinue | Sort-Object Name
            foreach ($pod in $podkatalogi) {
                if ($pod.Name -match "vampire" -and $pod.Name -match "night road") {
                    if (Znajdz-ResourcesWKatalogu -Sciezka $pod.FullName) { return $pod.FullName }
                }
            }
            foreach ($pod in $podkatalogi) {
                if ($pod.Name -match "night road") {
                    if (Znajdz-ResourcesWKatalogu -Sciezka $pod.FullName) { return $pod.FullName }
                }
            }
        } catch {}
    }
    return $null
}

Write-Host "Instalator spolszczenia: Vampire: The Masquerade — Night Road"
Write-Host ""

if (Get-Process -Name "NightRoad" -ErrorAction SilentlyContinue) {
    Write-Host "BŁĄD: Gra NightRoad.exe jest aktualnie uruchomiona. Zamknij ją i uruchom instalator ponownie." -ForegroundColor Red
    exit 1
}

if ([string]::IsNullOrWhiteSpace($KatalogGry)) {
    $KatalogGry = Wykryj-KatalogGrySteam
    if ($KatalogGry) {
        Write-Host "Wykryto instalację gry: $KatalogGry"
    } elseif ($BezPytan) {
        Write-Host "BŁĄD: Nie wykryto automatycznie folderu gry. Podaj ścieżkę parametrem -KatalogGry." -ForegroundColor Red
        exit 1
    } else {
        Write-Host "Nie wykryto automatycznie folderu z grą na Steamie."
        Write-Host "Wpisz lub przeciągnij tutaj ścieżkę do folderu gry (np. ...\Vampire The Masquerade — Night Road):"
        while ($true) {
            $wej = Read-Host "Ścieżka do folderu gry"
            if (Znajdz-ResourcesWKatalogu -Sciezka $wej) {
                $KatalogGry = $wej
                break
            }
            Write-Host "Nie znaleziono pliku resources\app.asar w: $wej. Spróbuj ponownie." -ForegroundColor Yellow
        }
    }
}

$resourcesDir = Znajdz-ResourcesWKatalogu -Sciezka $KatalogGry
if (-not $resourcesDir) {
    Write-Host "BŁĄD: Nie znaleziono pliku resources\app.asar w: $KatalogGry" -ForegroundColor Red
    exit 1
}

$docelowyAsar = Join-Path $resourcesDir "app.asar"
$kopiaOryg = Join-Path $resourcesDir "app.asar.oryginal"

if ($Przywroc) {
    if (-not (Test-Path -LiteralPath $kopiaOryg -PathType Leaf)) {
        Write-Host "BŁĄD: Brak kopii zapasowej oryginału: $kopiaOryg" -ForegroundColor Red
        Write-Host "Aby przywrócić oryginalne pliki, użyj na Steamie: Właściwości -> Zainstalowane pliki -> Sprawdź spójność plików gry."
        exit 1
    }
    [System.IO.File]::Copy($kopiaOryg, $docelowyAsar, $true)
    Write-Host "Przywrócono oryginalny plik gry: $docelowyAsar" -ForegroundColor Green
    exit 0
}

if (-not (Test-Path -LiteralPath $kopiaOryg -PathType Leaf)) {
    if (-not (Test-Path -LiteralPath $docelowyAsar -PathType Leaf)) {
        Write-Host "BŁĄD: Brak pliku app.asar w: $resourcesDir" -ForegroundColor Red
        exit 1
    }
    $naglowek = [AsarTool]::ReadHeader($docelowyAsar)
    if ([AsarTool]::HeaderHasPath($naglowek, "deploy/lang_pl.js")) {
        Write-Host "BŁĄD: Wykryto już zmodyfikowany plik app.asar, ale brakuje kopii zapasowej (app.asar.oryginal)." -ForegroundColor Red
        Write-Host "Wykonaj na Steamie 'Sprawdź spójność plików gry', a następnie uruchom instalator ponownie."
        exit 1
    }
    if (-not [AsarTool]::HeaderHasPath($naglowek, "deploy/scenes/startup.txt") -or
        -not [AsarTool]::HeaderHasPath($naglowek, "deploy/util.js")) {
        Write-Host "BŁĄD: Plik $docelowyAsar nie wygląda na oryginalną instalację Vampire: The Masquerade — Night Road." -ForegroundColor Red
        exit 1
    }
    [System.IO.File]::Copy($docelowyAsar, $kopiaOryg, $false)
    Write-Host "Utworzono kopię zapasową oryginału: $kopiaOryg"
} else {
    $naglowekKopii = [AsarTool]::ReadHeader($kopiaOryg)
    if ([AsarTool]::HeaderHasPath($naglowekKopii, "deploy/lang_pl.js")) {
        Write-Host "BŁĄD: Plik kopii zapasowej $kopiaOryg jest już spatchowany zamiast być czystym oryginałem." -ForegroundColor Red
        Write-Host "Przywróć czyste pliki przez Steam ('Sprawdź spójność plików gry') i uruchom instalator ponownie."
        exit 1
    }
}

$rootDir = $PSScriptRoot
$danePlDir = Join-Path $rootDir "dane\pl"
$manifestPath = Join-Path $rootDir "dane\manifest_scen.json"
$kodPlDir = Join-Path $rootDir "kod_pl"
$grafikiPlDir = Join-Path $rootDir "grafiki_pl"

foreach ($wym in @($danePlDir, $manifestPath, $kodPlDir, $grafikiPlDir)) {
    if (-not (Test-Path -LiteralPath $wym)) {
        Write-Host "BŁĄD: Brak wymaganego zasobu łatki: $wym" -ForegroundColor Red
        exit 1
    }
}

$tmpAsar = Join-Path $resourcesDir "app.asar.pl.tmp"
if (Test-Path -LiteralPath $tmpAsar) {
    Remove-Item -LiteralPath $tmpAsar -Force
}

Write-Host "Nakładanie spolszczenia na bazie: $kopiaOryg"
try {
    [NightRoadPatcher]::PatchujAsar($kopiaOryg, $tmpAsar, $danePlDir, $manifestPath, $kodPlDir, $grafikiPlDir)
    [System.IO.File]::Copy($tmpAsar, $docelowyAsar, $true)
} finally {
    if (Test-Path -LiteralPath $tmpAsar) {
        Remove-Item -LiteralPath $tmpAsar -Force -ErrorAction SilentlyContinue
    }
}

Write-Host ""
Write-Host "=== SPOLSZCZENIE ZAINSTALOWANE POMYŚLNIE ===" -ForegroundColor Green
Write-Host "Docelowy plik gry: $docelowyAsar"
Write-Host "Kopia oryginału:   $kopiaOryg"
Write-Host ""
Write-Host "Co znajdziesz w grze (Menu -> Ustawienia):"
Write-Host "  * Przełącznik języka: Polski / English"
Write-Host "  * Styl widoku: Nocna Trasa (V5) (wariant ciemny i jasny + wybór koloru dialogów)"
Write-Host "  * Panele boczne V5 (HUD): działają opcjonalnie w każdym motywie"
Write-Host ""
Write-Host "Aby wrócić do oryginalnej wersji Steam, uruchom PRZYWROC_ORYGINAL.bat."

if (-not $BezPauzy) {
    Write-Host ""
    Read-Host "Naciśnij Enter, aby zamknąć" | Out-Null
}
exit 0
