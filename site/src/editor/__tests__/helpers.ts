// 测试用的假存储:同步、可以指定初始内容。
export function memory(initial: string | null, failWrites = false) {
  let value = initial
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      if (failWrites) throw new Error("QuotaExceededError")
      value = next
    },
    raw: () => value,
  }
}
